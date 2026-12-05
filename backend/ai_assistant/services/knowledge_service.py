import json
from pathlib import Path

class KnowledgeService:
    @staticmethod
    def get_context(intents):
        """
        Retrieves matching documentation segments from project.json and modules.json.
        """
        knowledge_dir = Path(__file__).resolve().parent.parent / 'knowledge'
        project_path = knowledge_dir / 'project.json'
        modules_path = knowledge_dir / 'modules.json'

        project_data = {}
        modules_data = {}

        try:
            if project_path.exists():
                with open(project_path, 'r', encoding='utf-8') as f:
                    project_data = json.load(f).get('project', {})
        except Exception:
            pass

        try:
            if modules_path.exists():
                with open(modules_path, 'r', encoding='utf-8') as f:
                    modules_data = json.load(f).get('modules', {})
        except Exception:
            pass

        context_blocks = []

        for intent in intents:
            if intent == 'PROJECT_OVERVIEW':
                desc = project_data.get('description', '')
                objs = "\n- ".join(project_data.get('objectives', []))
                feats = "\n- ".join(project_data.get('features', []))
                context_blocks.append(
                    f"## Project Overview\n{desc}\n\nObjectives:\n- {objs}\n\nFeatures:\n- {feats}"
                )
            elif intent == 'UNRELATED':
                context_blocks.append(
                    "Note: The user is asking about an unrelated topic. We must politely refuse to answer anything outside the scope of the Decision Assistant project."
                )
            elif intent == 'UNKNOWN':
                context_blocks.append(
                    "Note: The topic is not explicitly matched in the database. Give a generic explanation of Decision Assistant's capabilities."
                )
            else:
                # Look in modules.json
                module_key = intent.lower()
                # Special cases if intent name differs slightly from key in modules.json
                if intent == 'MOBILE_APP':
                    module_key = 'mobile_application'
                elif intent == 'WEIGHTED_SCORING':
                    module_key = 'weighted_scoring'
                elif intent == 'PROS_CONS':
                    module_key = 'pros_cons'
                elif intent == 'RISK_ASSESSMENT':
                    module_key = 'risk_assessment'
                elif intent == 'FINANCIAL_ANALYSIS':
                    module_key = 'financial_analysis'
                elif intent == 'RECOMMENDATION':
                    module_key = 'recommendation_engine'
                elif intent == 'WHAT_IF_ANALYSIS':
                    module_key = 'what_if_analysis'
                elif intent == 'AI_ASSISTANT':
                    module_key = 'ai_assistant'

                if module_key in modules_data:
                    mod = modules_data[module_key]
                    title = mod.get('title', intent)
                    desc = mod.get('description', '')
                    feats = "\n- ".join(mod.get('features', []))
                    context_blocks.append(
                        f"## Module: {title}\nDescription: {desc}\nFeatures:\n- {feats}"
                    )

        if not context_blocks:
            # Fallback default project overview
            desc = project_data.get('description', 'Decision Assistant AI-powered platform')
            context_blocks.append(f"## Project Overview\n{desc}")

        return "\n\n".join(context_blocks)
