from django.db import models
from django.conf import settings

class Decision(models.Model):
    STATUS_CHOICES = (
        ('draft', 'Draft'),
        ('in_progress', 'In Progress'),
        ('completed', 'Completed'),
        ('archived', 'Archived'),
    )
    IMPORTANCE_CHOICES = (
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
    )
    CATEGORY_CHOICES = (
        ('career', 'Career'),
        ('finance', 'Finance'),
        ('education', 'Education'),
        ('personal', 'Personal'),
        ('technology', 'Technology'),
        ('business', 'Business'),
        ('lifestyle', 'Lifestyle'),
        ('relationships', 'Relationships'),
        ('other', 'Other'),
    )

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='decisions')
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    category = models.CharField(max_length=20, choices=CATEGORY_CHOICES, default='other')
    status = models.CharField(max_length=20, choices=STATUS_CHOICES, default='draft')
    importance = models.CharField(max_length=10, choices=IMPORTANCE_CHOICES, default='medium')
    deadline = models.DateField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.title} ({self.user.email})"


class DecisionOption(models.Model):
    decision = models.ForeignKey(Decision, on_delete=models.CASCADE, related_name='options')
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    estimated_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    notes = models.TextField(blank=True, default='')

    def __str__(self):
        return self.name


class Criterion(models.Model):
    decision = models.ForeignKey(Decision, on_delete=models.CASCADE, related_name='criteria')
    name = models.CharField(max_length=255)
    description = models.TextField(blank=True, default='')
    weight = models.DecimalField(max_digits=5, decimal_places=2, default=0.0) # Weight as percentage, e.g. 25.00 for 25%

    def __str__(self):
        return self.name


class OptionScore(models.Model):
    option = models.ForeignKey(DecisionOption, on_delete=models.CASCADE, related_name='scores')
    criterion = models.ForeignKey(Criterion, on_delete=models.CASCADE, related_name='option_scores')
    score = models.IntegerField(default=5) # 1 to 10

    class Meta:
        unique_together = ('option', 'criterion')


class ProCon(models.Model):
    option = models.ForeignKey(DecisionOption, on_delete=models.CASCADE, related_name='pros_cons')
    is_pro = models.BooleanField(default=True) # True = Pro, False = Con
    description = models.CharField(max_length=255)

    def __str__(self):
        return f"{'Pro' if self.is_pro else 'Con'}: {self.description}"


class RiskAssessment(models.Model):
    RISK_TYPE_CHOICES = (
        ('financial', 'Financial Risk'),
        ('career', 'Career Risk'),
        ('personal', 'Personal Risk'),
        ('technical', 'Technical Risk'),
        ('long_term', 'Long-Term Risk'),
        ('opportunity', 'Opportunity Risk'),
    )
    RISK_LEVEL_CHOICES = (
        ('very_low', 'Very Low'),
        ('low', 'Low'),
        ('medium', 'Medium'),
        ('high', 'High'),
        ('very_high', 'Very High'),
    )

    option = models.ForeignKey(DecisionOption, on_delete=models.CASCADE, related_name='risks')
    risk_type = models.CharField(max_length=20, choices=RISK_TYPE_CHOICES, default='financial')
    risk_level = models.CharField(max_length=15, choices=RISK_LEVEL_CHOICES, default='medium')
    probability = models.IntegerField(default=3) # 1 to 5
    impact = models.IntegerField(default=3) # 1 to 5
    risk_score = models.IntegerField(default=9) # probability * impact (1 to 25)
    mitigation = models.TextField(blank=True, default='')

    def save(self, *args, **kwargs):
        self.risk_score = self.probability * self.impact
        # Automatically set risk level based on score
        if self.risk_score <= 4:
            self.risk_level = 'very_low'
        elif self.risk_score <= 8:
            self.risk_level = 'low'
        elif self.risk_score <= 12:
            self.risk_level = 'medium'
        elif self.risk_score <= 19:
            self.risk_level = 'high'
        else:
            self.risk_level = 'very_high'
        super().save(*args, **kwargs)


class FinancialData(models.Model):
    option = models.OneToOneField(DecisionOption, on_delete=models.CASCADE, related_name='financials')
    initial_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    monthly_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    annual_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    expected_income = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    expected_savings = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)
    maintenance_cost = models.DecimalField(max_digits=12, decimal_places=2, default=0.0)


class Recommendation(models.Model):
    decision = models.OneToOneField(Decision, on_delete=models.CASCADE, related_name='recommendation')
    recommended_option = models.ForeignKey(DecisionOption, on_delete=models.SET_NULL, null=True, blank=True)
    overall_score = models.DecimalField(max_digits=5, decimal_places=2, default=0.0)
    confidence = models.CharField(max_length=50) # "High Confidence - 87%"
    explanation = models.TextField() # Store as JSON string (reasons list)
    tradeoffs = models.TextField() # Store as JSON string (tradeoffs list)
    created_at = models.DateTimeField(auto_now_add=True)


class DecisionTemplate(models.Model):
    name = models.CharField(max_length=255)
    category = models.CharField(max_length=20, choices=Decision.CATEGORY_CHOICES, default='other')
    description = models.TextField(blank=True, default='')
    criteria = models.TextField() # JSON string representation of list of default criteria dicts (name, weight)

    def __str__(self):
        return self.name


class ActivityLog(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='activity_logs')
    action = models.CharField(max_length=255)
    timestamp = models.DateTimeField(auto_now_add=True)

    def __str__(self):
        return f"{self.user.email} - {self.action} @ {self.timestamp}"
