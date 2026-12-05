import json
from decisions.models import Decision
from decisions.recommendation_engine import calculate_decision_scores

class DecisionContextService:
    @staticmethod
    def get_decision_context(decision_id, user):
        """
        Safely fetches active decision details for the user and formats it as context.
        """
        try:
            decision = Decision.objects.get(id=decision_id, user=user)
        except Decision.DoesNotExist:
            return "No decision found or unauthorized access to decision."

        # Compile scores and details using the recommendation calculation engine
        try:
            results = calculate_decision_scores(decision)
        except Exception:
            results = {}

        options = decision.options.all()
        criteria = decision.criteria.all()

        context_lines = [
            f"Active Decision Details:",
            f"- Title: {decision.title}",
            f"- Category: {decision.category}",
            f"- Importance: {decision.importance}",
            f"- Description: {decision.description or 'None'}"
        ]

        if criteria:
            context_lines.append("\nCriteria weights:")
            for c in criteria:
                context_lines.append(f"  * {c.name}: {c.weight}%")

        if options:
            context_lines.append("\nOptions analysis:")
            for opt in options:
                # Get pros/cons
                pros = [p.description for p in opt.pros_cons.all() if p.is_pro]
                cons = [p.description for p in opt.pros_cons.all() if not p.is_pro]
                
                # Get risks
                risks = [f"{r.risk_type} (Score: {r.risk_score}/25, Level: {r.risk_level})" for r in opt.risks.all()]
                
                # Financials
                fin_str = ""
                if hasattr(opt, 'financials'):
                    f = opt.financials
                    fin_str = f"Initial Cost: ${f.initial_cost:,.2f}, Monthly: ${f.monthly_cost:,.2f}, Maintenance: ${f.maintenance_cost:,.2f}"
                
                context_lines.append(f"  * Alternative: {opt.name}")
                if opt.description:
                    context_lines.append(f"    Description: {opt.description}")
                if pros:
                    context_lines.append(f"    Pros: {', '.join(pros)}")
                if cons:
                    context_lines.append(f"    Cons: {', '.join(cons)}")
                if risks:
                    context_lines.append(f"    Risks: {'; '.join(risks)}")
                if fin_str:
                    context_lines.append(f"    Financials: {fin_str}")

        # Add calculated recommendations
        if results.get("recommended_option_name"):
            context_lines.append(f"\nCurrently Recommended Option: {results.get('recommended_option_name')}")
            context_lines.append(f"Score: {results.get('overall_score')}/100")
            context_lines.append(f"Confidence: {results.get('confidence')}")
            
            try:
                exps = json.loads(results.get("explanation", "[]"))
                if exps:
                    context_lines.append("Why Recommended:")
                    for e in exps:
                        context_lines.append(f"  - {e}")
            except Exception:
                pass

        return "\n".join(context_lines)
