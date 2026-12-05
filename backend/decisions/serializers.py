from rest_framework import serializers
from .models import (
    Decision, DecisionOption, Criterion, OptionScore, ProCon, RiskAssessment, FinancialData, Recommendation, DecisionTemplate, ActivityLog
)

class OptionScoreSerializer(serializers.ModelSerializer):
    class Meta:
        model = OptionScore
        fields = '__all__'

class ProConSerializer(serializers.ModelSerializer):
    class Meta:
        model = ProCon
        fields = '__all__'

class RiskAssessmentSerializer(serializers.ModelSerializer):
    class Meta:
        model = RiskAssessment
        fields = '__all__'
        read_only_fields = ('risk_score', 'risk_level')

    def to_internal_value(self, data):
        if isinstance(data, dict) and 'id' in data:
            data = data.copy()
            data.pop('id', None)
        return super().to_internal_value(data)

class FinancialDataSerializer(serializers.ModelSerializer):
    class Meta:
        model = FinancialData
        fields = '__all__'
        read_only_fields = ('option',)

class DecisionOptionSerializer(serializers.ModelSerializer):
    scores = OptionScoreSerializer(many=True, read_only=True)
    pros_cons = ProConSerializer(many=True, read_only=True)
    risks = RiskAssessmentSerializer(many=True, read_only=True)
    financials = FinancialDataSerializer(read_only=True)

    class Meta:
        model = DecisionOption
        fields = '__all__'

class CriterionSerializer(serializers.ModelSerializer):
    class Meta:
        model = Criterion
        fields = '__all__'

class RecommendationSerializer(serializers.ModelSerializer):
    class Meta:
        model = Recommendation
        fields = '__all__'

class DecisionSerializer(serializers.ModelSerializer):
    options = DecisionOptionSerializer(many=True, read_only=True)
    criteria = CriterionSerializer(many=True, read_only=True)
    recommendation = RecommendationSerializer(read_only=True)
    user_email = serializers.EmailField(source='user.email', read_only=True)
    deadline = serializers.DateField(required=False, allow_null=True)

    class Meta:
        model = Decision
        fields = '__all__'
        read_only_fields = ('user',)

    def to_internal_value(self, data):
        if isinstance(data, dict) and data.get('deadline') == '':
            data = data.copy()
            data['deadline'] = None
        return super().to_internal_value(data)

class DecisionTemplateSerializer(serializers.ModelSerializer):
    class Meta:
        model = DecisionTemplate
        fields = '__all__'

class ActivityLogSerializer(serializers.ModelSerializer):
    user_email = serializers.EmailField(source='user.email', read_only=True)

    class Meta:
        model = ActivityLog
        fields = '__all__'
