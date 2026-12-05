import json
from decimal import Decimal
from .models import Decision, DecisionOption, Criterion, OptionScore, ProCon, RiskAssessment, FinancialData

def calculate_decision_scores(decision):
    """
    Core engine calculation that computes weighted scores, risks, financial summaries, 
    and recommendations for a decision. Can be used for standard retrieval or dynamic
    'What If?' scenario analysis.
    """
    options = decision.options.all()
    criteria = decision.criteria.all()
    
    if not options or not criteria:
        return {
            "recommended_option_id": None,
            "overall_score": 0.0,
            "confidence": "Low Confidence - Incomplete Data",
            "explanation": json.dumps(["Please add options and criteria to calculate recommendation."]),
            "tradeoffs": json.dumps(["No data available."]),
            "options_analysis": []
        }
        
    # Standardize weights so they sum up to 100%
    total_weight = sum(c.weight for c in criteria)
    if total_weight == 0:
        total_weight = Decimal('1.0')
        
    normalized_criteria = []
    for c in criteria:
        normalized_criteria.append({
            "id": c.id,
            "name": c.name,
            "weight_pct": float(c.weight / total_weight) * 100,
            "weight_ratio": float(c.weight / total_weight)
        })

    options_analysis = []
    
    for option in options:
        # Calculate Weighted Score
        weighted_score_sum = 0.0
        scores_by_criterion = {}
        
        for nc in normalized_criteria:
            # Find score
            score_obj = OptionScore.objects.filter(option=option, criterion_id=nc["id"]).first()
            score_val = score_obj.score if score_obj else 5.0 # default to middle score
            weighted_contribution = float(score_val) * nc["weight_ratio"]
            weighted_score_sum += weighted_contribution
            scores_by_criterion[nc["name"]] = {
                "score": score_val,
                "weighted_contribution": round(weighted_contribution * 10, 2)
            }
            
        # Final normalized score out of 100 (scores are 1-10)
        overall_score = round(weighted_score_sum * 10, 2)
        
        # Risk summary
        risks = option.risks.all()
        avg_risk_score = sum(r.risk_score for r in risks) / len(risks) if risks else 5.0
        highest_risk = max([r.risk_score for r in risks]) if risks else 0
        
        # Pros & Cons counts
        pros = [p.description for p in option.pros_cons.all() if p.is_pro]
        cons = [p.description for p in option.pros_cons.all() if not p.is_pro]
        
        # Financial summary
        fin_summary = {}
        if hasattr(option, 'financials'):
            f = option.financials
            fin_summary = {
                "initial_cost": float(f.initial_cost),
                "monthly_cost": float(f.monthly_cost),
                "annual_cost": float(f.annual_cost),
                "expected_income": float(f.expected_income),
                "expected_savings": float(f.expected_savings),
                "maintenance_cost": float(f.maintenance_cost),
                "total_annual_outflow": float(f.annual_cost + (f.monthly_cost * 12) + f.maintenance_cost),
                "total_annual_inflow": float(f.expected_income + f.expected_savings),
            }
            
        options_analysis.append({
            "id": option.id,
            "name": option.name,
            "description": option.description,
            "overall_score": overall_score,
            "scores_by_criterion": scores_by_criterion,
            "avg_risk_score": round(avg_risk_score, 2),
            "highest_risk": highest_risk,
            "pros": pros,
            "cons": cons,
            "financials": fin_summary
        })
        
    # Sort options by overall_score descending
    options_analysis.sort(key=lambda x: x["overall_score"], reverse=True)
    
    top_option = options_analysis[0]
    runner_up = options_analysis[1] if len(options_analysis) > 1 else None
    
    # Calculate Confidence
    # High confidence if top option is > 5 points ahead of runner up and we have pros/cons/risks filled out.
    confidence_pct = 60 # base
    if runner_up:
        diff = top_option["overall_score"] - runner_up["overall_score"]
        confidence_pct += min(30, int(diff * 3))
    else:
        confidence_pct = 95
        
    # Completeness check
    has_risks = any(len(o["pros"]) > 0 for o in options_analysis)
    if has_risks:
        confidence_pct = min(100, confidence_pct + 10)
        
    confidence_label = "High Confidence" if confidence_pct >= 85 else ("Medium Confidence" if confidence_pct >= 70 else "Low Confidence")
    confidence_str = f"{confidence_label} - {confidence_pct}%"
    
    # Reasons "Why this option?"
    reasons = []
    reasons.append(f"Highest overall performance score of {top_option['overall_score']}/100 based on your criteria weights.")
    
    # Find best criteria for top option
    best_criteria = sorted(top_option["scores_by_criterion"].items(), key=lambda x: x[1]["score"], reverse=True)
    if best_criteria:
        reasons.append(f"Strongest score in '{best_criteria[0][0]}' ({best_criteria[0][1]['score']}/10).")
        
    if top_option["avg_risk_score"] < 8.0:
        reasons.append("Relatively low average risk profile compared to alternative scenarios.")
        
    if len(top_option["pros"]) > len(top_option["cons"]):
        reasons.append("Higher ratio of positive advantages (pros) relative to drawbacks.")
        
    # Trade-offs
    tradeoffs = []
    if runner_up:
        # Check if runner up has a cheaper cost
        top_cost = float(top_option.get("financials", {}).get("initial_cost") or 0.0)
        runner_cost = float(runner_up.get("financials", {}).get("initial_cost") or 0.0)
        if top_cost > runner_cost:
            tradeoffs.append(f"Selecting {top_option['name']} requires a higher initial investment of ${top_cost:,.2f} vs ${runner_cost:,.2f} for {runner_up['name']}.")
            
        # Check if runner up excels in some high-weight criterion
        for nc in normalized_criteria:
            top_score = top_option["scores_by_criterion"].get(nc["name"], {}).get("score", 0)
            runner_score = runner_up["scores_by_criterion"].get(nc["name"], {}).get("score", 0)
            if runner_score > top_score and nc["weight_pct"] >= 15.0:
                tradeoffs.append(f"You sacrifice some level of '{nc['name']}' where {runner_up['name']} scores higher ({runner_score}/10 vs {top_score}/10).")
                
    if not tradeoffs:
        tradeoffs.append("Minimal trade-offs detected based on current criteria rankings.")
        
    return {
        "recommended_option_id": top_option["id"],
        "overall_score": top_option["overall_score"],
        "confidence": confidence_str,
        "explanation": json.dumps(reasons),
        "tradeoffs": json.dumps(tradeoffs),
        "options_analysis": options_analysis
    }
