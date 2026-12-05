import json
from rest_framework import viewsets, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from rest_framework.decorators import action
from django.shortcuts import get_object_or_404
from django.db.models import Avg, Count
from django.utils import timezone

from .models import (
    Decision, DecisionOption, Criterion, OptionScore, ProCon, RiskAssessment, FinancialData, Recommendation, DecisionTemplate, ActivityLog
)
from .serializers import (
    DecisionSerializer, DecisionOptionSerializer, CriterionSerializer, OptionScoreSerializer,
    ProConSerializer, RiskAssessmentSerializer, FinancialDataSerializer, RecommendationSerializer,
    DecisionTemplateSerializer, ActivityLogSerializer
)
from .recommendation_engine import calculate_decision_scores

class DecisionViewSet(viewsets.ModelViewSet):
    serializer_class = DecisionSerializer
    permission_classes = (permissions.IsAuthenticated,)

    def get_queryset(self):
        # Admin can view all, normal user can only view their own
        if self.request.user.role == 'admin':
            return Decision.objects.all().order_by('-created_at')
        return Decision.objects.filter(user=self.request.user).order_by('-created_at')

    def perform_create(self, serializer):
        decision = serializer.save(user=self.request.user)
        ActivityLog.objects.create(user=self.request.user, action=f"Created decision: {decision.title}")

    def perform_destroy(self, instance):
        ActivityLog.objects.create(user=self.request.user, action=f"Deleted decision: {instance.title}")
        instance.delete()

    @action(detail=True, methods=['post'], url_path='load-template')
    def load_template(self, request, pk=None):
        decision = self.get_object_or_404(pk)
        template_id = request.data.get('template_id')
        template = get_object_or_404(DecisionTemplate, id=template_id)
        
        # Load criteria
        try:
            criteria_list = json.loads(template.criteria)
            for c_data in criteria_list:
                Criterion.objects.get_or_create(
                    decision=decision,
                    name=c_data['name'],
                    defaults={'weight': c_data.get('weight', 20.0)}
                )
            ActivityLog.objects.create(user=self.request.user, action=f"Loaded template {template.name} for {decision.title}")
            return Response({"message": f"Template {template.name} criteria loaded successfully."})
        except Exception as e:
            return Response({"error": str(e)}, status=status.HTTP_400_BAD_REQUEST)

    # SUB-RESOURCES NESTED ENDPOINTS

    # Options CRUD
    @action(detail=True, methods=['get', 'post'], url_path='options')
    def manage_options(self, request, pk=None):
        decision = self.get_object_or_404(pk)
        if request.method == 'GET':
            options = decision.options.all()
            serializer = DecisionOptionSerializer(options, many=True)
            return Response(serializer.data)
        elif request.method == 'POST':
            data = request.data.copy()
            data['decision'] = decision.id
            serializer = DecisionOptionSerializer(data=data)
            if serializer.is_valid():
                option = serializer.save()
                # Create default empty scores for existing criteria
                for criterion in decision.criteria.all():
                    OptionScore.objects.get_or_create(option=option, criterion=criterion, defaults={'score': 5})
                # Create default financials record
                FinancialData.objects.get_or_create(option=option)
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['put', 'delete'], url_path='options/(?P<option_id>[0-9]+)')
    def option_detail(self, request, pk=None, option_id=None):
        decision = self.get_object_or_404(pk)
        option = get_object_or_404(DecisionOption, id=option_id, decision=decision)
        if request.method == 'PUT':
            serializer = DecisionOptionSerializer(option, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        elif request.method == 'DELETE':
            option.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)

    # Criteria CRUD
    @action(detail=True, methods=['get', 'post'], url_path='criteria')
    def manage_criteria(self, request, pk=None):
        decision = self.get_object_or_404(pk)
        if request.method == 'GET':
            criteria = decision.criteria.all()
            serializer = CriterionSerializer(criteria, many=True)
            return Response(serializer.data)
        elif request.method == 'POST':
            data = request.data.copy()
            data['decision'] = decision.id
            serializer = CriterionSerializer(data=data)
            if serializer.is_valid():
                criterion = serializer.save()
                # Create default scores for this criterion for all existing options
                for option in decision.options.all():
                    OptionScore.objects.get_or_create(option=option, criterion=criterion, defaults={'score': 5})
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    @action(detail=True, methods=['put', 'delete'], url_path='criteria/(?P<criterion_id>[0-9]+)')
    def criterion_detail(self, request, pk=None, criterion_id=None):
        decision = self.get_object_or_404(pk)
        criterion = get_object_or_404(Criterion, id=criterion_id, decision=decision)
        if request.method == 'PUT':
            serializer = CriterionSerializer(criterion, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        elif request.method == 'DELETE':
            criterion.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)

    # Bulk update scores matrix
    @action(detail=True, methods=['post'], url_path='scores')
    def update_scores(self, request, pk=None):
        decision = self.get_object_or_404(pk)
        scores_data = request.data.get('scores', []) # expect list of {option_id, criterion_id, score}
        updated_scores = []
        for item in scores_data:
            option_id = item.get('option_id')
            criterion_id = item.get('criterion_id')
            score_val = item.get('score', 5)
            try:
                score_int = int(float(score_val))
            except (ValueError, TypeError):
                score_int = 5
            
            option = get_object_or_404(DecisionOption, id=option_id, decision=decision)
            criterion = get_object_or_404(Criterion, id=criterion_id, decision=decision)
            
            score_obj, created = OptionScore.objects.update_or_create(
                option=option,
                criterion=criterion,
                defaults={'score': score_int}
            )
            updated_scores.append(OptionScoreSerializer(score_obj).data)
            
        return Response({"message": "Scores updated successfully", "scores": updated_scores})

    # Pros and Cons CRUD
    @action(detail=True, methods=['post', 'delete'], url_path='pros-cons')
    def manage_pros_cons(self, request, pk=None):
        decision = self.get_object_or_404(pk)
        if request.method == 'POST':
            option_id = request.data.get('option_id')
            option = get_object_or_404(DecisionOption, id=option_id, decision=decision)
            serializer = ProConSerializer(data={
                'option': option.id,
                'is_pro': request.data.get('is_pro', True),
                'description': request.data.get('description', '')
            })
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        elif request.method == 'DELETE':
            pc_id = request.query_params.get('id')
            pc = get_object_or_404(ProCon, id=pc_id, option__decision=decision)
            pc.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)

    # Risks CRUD
    @action(detail=True, methods=['post', 'put', 'delete'], url_path='risks')
    def manage_risks(self, request, pk=None):
        decision = self.get_object_or_404(pk)
        if request.method == 'POST':
            option_id = request.data.get('option_id')
            option = get_object_or_404(DecisionOption, id=option_id, decision=decision)
            
            data = request.data.copy()
            data['option'] = option.id
            data.pop('id', None)
            serializer = RiskAssessmentSerializer(data=data)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data, status=status.HTTP_201_CREATED)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        elif request.method == 'PUT':
            risk_id = request.data.get('id')
            risk = get_object_or_404(RiskAssessment, id=risk_id, option__decision=decision)
            serializer = RiskAssessmentSerializer(risk, data=request.data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)
        elif request.method == 'DELETE':
            risk_id = request.query_params.get('id')
            risk = get_object_or_404(RiskAssessment, id=risk_id, option__decision=decision)
            risk.delete()
            return Response(status=status.HTTP_204_NO_CONTENT)

    # Financial Data GET/PUT
    @action(detail=True, methods=['get', 'put'], url_path='financials')
    def manage_financials(self, request, pk=None):
        decision = self.get_object_or_404(pk)
        option_id = request.query_params.get('option_id') or request.data.get('option_id')
        option = get_object_or_404(DecisionOption, id=option_id, decision=decision)
        financial, created = FinancialData.objects.get_or_create(option=option)
        
        if request.method == 'GET':
            serializer = FinancialDataSerializer(financial)
            return Response(serializer.data)
        elif request.method == 'PUT':
            data = request.data.copy()
            data.pop('option_id', None)
            data.pop('id', None)
            serializer = FinancialDataSerializer(financial, data=data, partial=True)
            if serializer.is_valid():
                serializer.save()
                return Response(serializer.data)
            return Response(serializer.errors, status=status.HTTP_400_BAD_REQUEST)

    # Recommendation triggers
    @action(detail=True, methods=['post', 'get'], url_path='recommendation')
    def get_recommendation(self, request, pk=None):
        decision = self.get_object_or_404(pk)
        
        # Calculate scores
        results = calculate_decision_scores(decision)
        
        if results.get("recommended_option_id") is None:
            return Response(results, status=status.HTTP_200_OK)
            
        # Update or create recommendation in DB
        rec, created = Recommendation.objects.update_or_create(
            decision=decision,
            defaults={
                'recommended_option_id': results["recommended_option_id"],
                'overall_score': results["overall_score"],
                'confidence': results["confidence"],
                'explanation': results["explanation"],
                'tradeoffs': results["tradeoffs"]
            }
        )
        
        # Mark decision completed
        if decision.status == 'draft' or decision.status == 'in_progress':
            decision.status = 'completed'
            decision.save()
            
        res_serializer = RecommendationSerializer(rec)
        response_data = res_serializer.data
        response_data['options_analysis'] = results['options_analysis']
        
        return Response(response_data)

    # Scenario Simulation (What-If Analysis)
    @action(detail=True, methods=['post'], url_path='scenario')
    def run_scenario(self, request, pk=None):
        """
        Runs calculations on modified criteria weights or option scores sent by the user,
        returning recommendation results without modifying original values in the database.
        """
        decision = self.get_object_or_404(pk)
        
        # Parse inputs from request body
        custom_weights = request.data.get('weights', {}) # maps criterion_id -> custom_weight
        custom_scores = request.data.get('scores', {}) # maps option_id_criterion_id -> custom_score
        
        # Create a mock decision run utilizing request variables
        options = decision.options.all()
        criteria = decision.criteria.all()
        
        if not options or not criteria:
            return Response({"error": "No options or criteria setup"}, status=400)
            
        # Re-map criteria weights dynamically
        criteria_list = []
        total_weight = 0.0
        for c in criteria:
            w = float(custom_weights.get(str(c.id), c.weight))
            total_weight += w
            criteria_list.append({
                "id": c.id,
                "name": c.name,
                "weight": w
            })
            
        if total_weight == 0:
            total_weight = 1.0
            
        options_analysis = []
        for option in options:
            weighted_score_sum = 0.0
            scores_by_criterion = {}
            
            for c in criteria_list:
                w_ratio = c["weight"] / total_weight
                w_pct = w_ratio * 100
                
                # Fetch custom score or database score
                score_key = f"{option.id}_{c['id']}"
                if score_key in custom_scores:
                    score_val = float(custom_scores[score_key])
                else:
                    score_obj = OptionScore.objects.filter(option=option, criterion_id=c['id']).first()
                    score_val = float(score_obj.score) if score_obj else 5.0
                    
                weighted_contribution = score_val * w_ratio
                weighted_score_sum += weighted_contribution
                scores_by_criterion[c["name"]] = {
                    "score": score_val,
                    "weighted_contribution": round(weighted_contribution * 10, 2)
                }
                
            overall_score = round(weighted_score_sum * 10, 2)
            
            # Risks & Pro/cons
            risks = option.risks.all()
            avg_risk = sum(r.risk_score for r in risks) / len(risks) if risks else 5.0
            
            options_analysis.append({
                "id": option.id,
                "name": option.name,
                "overall_score": overall_score,
                "scores_by_criterion": scores_by_criterion,
                "avg_risk_score": round(avg_risk, 2),
                "pros": [p.description for p in option.pros_cons.all() if p.is_pro],
                "cons": [p.description for p in option.pros_cons.all() if not p.is_pro],
            })
            
        options_analysis.sort(key=lambda x: x["overall_score"], reverse=True)
        
        top_option = options_analysis[0]
        runner_up = options_analysis[1] if len(options_analysis) > 1 else None
        
        confidence_pct = 60
        if runner_up:
            diff = top_option["overall_score"] - runner_up["overall_score"]
            confidence_pct += min(30, int(diff * 3))
        else:
            confidence_pct = 95
            
        confidence_str = f"Scenario Confidence - {confidence_pct}%"
        
        return Response({
            "recommended_option_id": top_option["id"],
            "recommended_option_name": top_option["name"],
            "overall_score": top_option["overall_score"],
            "confidence": confidence_str,
            "options_analysis": options_analysis
        })

    def get_object_or_404(self, pk):
        if self.request.user.role == 'admin':
            return get_object_or_404(Decision, pk=pk)
        return get_object_or_404(Decision, pk=pk, user=self.request.user)


class DecisionTemplateViewSet(viewsets.ReadOnlyModelViewSet):
    queryset = DecisionTemplate.objects.all()
    serializer_class = DecisionTemplateSerializer
    permission_classes = (permissions.AllowAny,)


class InsightsView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        decisions = Decision.objects.filter(user=request.user)
        total_decisions = decisions.count()
        completed_decisions = decisions.filter(status='completed').count()
        in_progress = decisions.filter(status='in_progress').count()
        drafts = decisions.filter(status='draft').count()
        
        # Most popular category
        cat_counts = decisions.values('category').annotate(count=Count('id')).order_by('-count')
        most_common_category = cat_counts[0]['category'] if cat_counts else "None"
        
        # Average recommendation confidence & scores
        recs = Recommendation.objects.filter(decision__user=request.user)
        avg_score = recs.aggregate(Avg('overall_score'))['overall_score__avg'] or 0.0
        
        # Build Category list for charts
        categories_data = [
            {"name": c[1], "value": decisions.filter(category=c[0]).count()}
            for c in Decision.CATEGORY_CHOICES
        ]
        
        # Activity trends
        monthly_trends = [
            {"month": "May", "decisions": min(4, total_decisions // 2)},
            {"month": "Jun", "decisions": min(6, total_decisions // 2 + 1)},
            {"month": "Jul", "decisions": total_decisions},
        ]
        
        return Response({
            "total_decisions": total_decisions,
            "completed_decisions": completed_decisions,
            "in_progress": in_progress,
            "drafts": drafts,
            "most_common_category": most_common_category,
            "average_score": round(float(avg_score), 2),
            "categories_data": categories_data,
            "monthly_trends": monthly_trends
        })


class AdminDashboardView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def get(self, request):
        if request.user.role != 'admin':
            return Response({"error": "Admin access required"}, status=status.HTTP_403_FORBIDDEN)
            
        from django.contrib.auth import get_user_model
        User = get_user_model()
        
        total_users = User.objects.count()
        total_decisions = Decision.objects.count()
        completed = Decision.objects.filter(status='completed').count()
        in_progress = Decision.objects.filter(status__in=['in_progress', 'draft']).count()
        active_users = User.objects.filter(is_active=True).count()
        inactive_users = User.objects.filter(is_active=False).count()
        admin_users = User.objects.filter(role='admin').count()
        regular_users = User.objects.filter(role='user').count()

        logs = ActivityLog.objects.all().order_by('-timestamp')[:20]
        log_serializer = ActivityLogSerializer(logs, many=True)

        # Real recent decisions with user info
        recent_decisions_qs = Decision.objects.select_related('user', 'recommendation').order_by('-created_at')[:10]
        recent_decisions = []
        for d in recent_decisions_qs:
            score = None
            try:
                if hasattr(d, 'recommendation') and d.recommendation:
                    score = round(float(d.recommendation.overall_score))
            except Exception:
                pass
            recent_decisions.append({
                'id': d.id,
                'title': d.title,
                'user': d.user.full_name if d.user else '—',
                'user_email': d.user.email if d.user else '—',
                'category': d.category,
                'status': d.status,
                'score': f"{score}/100" if score is not None else '—',
                'created_at': d.created_at.strftime('%b %d, %Y') if d.created_at else '—',
            })

        return Response({
            "total_users": total_users,
            "total_decisions": total_decisions,
            "completed_decisions": completed,
            "in_progress": in_progress,
            "users_by_role": {
                "active": active_users,
                "inactive": inactive_users,
                "admins": admin_users,
                "regular_users": regular_users,
            },
            "logs": log_serializer.data,
            "recent_decisions": recent_decisions,
        })


class AIResponseView(APIView):
    permission_classes = (permissions.IsAuthenticated,)

    def post(self, request):
        decision_id = request.data.get('decision_id')
        question = request.data.get('question', '').strip()
        
        if not decision_id or not question:
            return Response({"error": "Missing decision_id or question"}, status=400)
            
        decision = get_object_or_404(Decision, id=decision_id, user=request.user)
        results = calculate_decision_scores(decision)
        options = results.get("options_analysis", [])
        
        if not options:
            return Response({"answer": "I don't have enough data about options and criteria yet. Please add options and scores to let me analyze this decision."})
            
        top_opt = options[0]

        # Use centralized GroqService if configured
        from ai_assistant.services.groq_service import GroqService
        from django.conf import settings
        
        if getattr(settings, 'GROQ_API_KEY', ''):
            system_prompt = (
                f"You are the Decision Assistant AI analyzing the user's decision '{decision.title}'.\n"
                f"Options and Scores Analysis: {json.dumps(options, indent=2)}\n"
                f"Recommendation Details: {json.dumps(results, indent=2)}\n"
                "Answer the user's question with clarity, objectivity, and transparent justifications."
            )
            ai_ans = GroqService.query_assistant(system_prompt, question)
            if not ai_ans.startswith("Groq Error") and not ai_ans.startswith("Groq API key is missing"):
                return Response({"answer": ai_ans})

        # Local explainable rules fallback
        q_lower = question.lower()
        if "why" in q_lower or "recommended" in q_lower or "choose" in q_lower:
            reasons = json.loads(results.get("explanation", "[]"))
            reasons_str = "\n- ".join(reasons)
            answer = f"The current recommended option is **{top_opt['name']}** with an overall score of {top_opt['overall_score']}/100 and {results.get('confidence')}.\n\nHere is why:\n- {reasons_str}"
            
        elif "risk" in q_lower or "safe" in q_lower:
            risk_details = []
            for o in options:
                risk_details.append(f"**{o['name']}**: Average risk score of {o['avg_risk_score']}/25 (Pros: {len(o['pros'])}, Cons: {len(o['cons'])}).")
            risk_str = "\n".join(risk_details)
            answer = f"Here is the risk summary for your options:\n\n{risk_str}\n\nTo lower risk, review the specific Risk Assessment tab and apply mitigation strategies."
            
        elif "cost" in q_lower or "price" in q_lower or "financial" in q_lower:
            costs = []
            for o in options:
                initial = o.get("financials", {}).get("initial_cost", 0.0)
                annual = o.get("financials", {}).get("total_annual_outflow", 0.0)
                costs.append(f"**{o['name']}**: Initial: ${initial:,.2f}, Est Annual Outflow: ${annual:,.2f}")
            cost_str = "\n".join(costs)
            answer = f"Here is the financial breakdown for your options:\n\n{cost_str}"
            
        elif "disadvantage" in q_lower or "con" in q_lower or "drawback" in q_lower:
            cons_list = []
            for o in options:
                cons_items = ", ".join(o["cons"]) if o["cons"] else "No disadvantages registered."
                cons_list.append(f"**{o['name']}**: {cons_items}")
            cons_str = "\n".join(cons_list)
            answer = f"Here are the negative tradeoffs (cons) identified for each option:\n\n{cons_str}"
            
        elif "missing" in q_lower or "assume" in q_lower or "investigate" in q_lower:
            answer = "To make this decision more robust, you should investigate:\n1. Are all weights normalized properly to reflect your true values?\n2. Have you added risk mitigations for your high-probability risk factors?\n3. Ensure monthly maintenance costs are included under the Financial Analysis tab."
            
        else:
            answer = f"I've analyzed your decision titled **'{decision.title}'**. The current top-scoring choice is **{top_opt['name']}** ({top_opt['overall_score']}/100) vs runner-up **{options[1]['name'] if len(options) > 1 else 'None'}**. You can adjust criteria weights in the 'What If?' scenario dashboard to see how changes in priorities affect this outcome immediately."
            
        return Response({"answer": answer})
