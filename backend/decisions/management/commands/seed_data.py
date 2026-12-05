# Create management directories and seed command in one go
import os
import json
from django.core.management.base import BaseCommand
from django.contrib.auth import get_user_model
from decisions.models import DecisionTemplate, Decision, DecisionOption, Criterion, OptionScore, ProCon, RiskAssessment, FinancialData

class Command(BaseCommand):
    help = 'Seeds initial templates, options, and criteria for Decision Assistant.'

    def handle(self, *args, **kwargs):
        User = get_user_model()
        
        # 1. Create Admin & Demo Users
        admin_user, created = User.objects.get_or_create(
            email='admin@decisionassistant.com',
            defaults={
                'full_name': 'System Admin',
                'role': 'admin',
                'is_staff': True,
                'is_superuser': True
            }
        )
        if created:
            admin_user.set_password('AdminPassword123!')
            admin_user.save()
            self.stdout.write(self.style.SUCCESS('Created admin user: admin@decisionassistant.com / AdminPassword123!'))

        demo_user, created = User.objects.get_or_create(
            email='demo@decisionassistant.com',
            defaults={
                'full_name': 'Jane Doe',
                'role': 'user'
            }
        )
        if created:
            demo_user.set_password('DemoPassword123!')
            demo_user.save()
            self.stdout.write(self.style.SUCCESS('Created demo user: demo@decisionassistant.com / DemoPassword123!'))

        # 2. Create Reusable Decision Templates
        templates_data = [
            {
                'name': 'Laptop Purchase',
                'category': 'technology',
                'description': 'Choose the ideal laptop by comparing price, processing power, battery longevity, weight, and build quality.',
                'criteria': [
                    {'name': 'Price', 'weight': 25.0},
                    {'name': 'Performance', 'weight': 30.0},
                    {'name': 'Battery Life', 'weight': 20.0},
                    {'name': 'Portability', 'weight': 15.0},
                    {'name': 'Reliability', 'weight': 10.0}
                ]
            },
            {
                'name': 'Job Change',
                'category': 'career',
                'description': 'Evaluate career opportunities based on compensation, growth potential, flexibility, security, and commute.',
                'criteria': [
                    {'name': 'Salary & Benefits', 'weight': 35.0},
                    {'name': 'Career Growth', 'weight': 25.0},
                    {'name': 'Work-Life Balance', 'weight': 20.0},
                    {'name': 'Job Security', 'weight': 10.0},
                    {'name': 'Company Culture', 'weight': 10.0}
                ]
            },
            {
                'name': 'Home Purchase',
                'category': 'finance',
                'description': 'Compare properties or buying vs renting options based on price, location safety, size, and long-term valuation.',
                'criteria': [
                    {'name': 'Purchase Cost', 'weight': 30.0},
                    {'name': 'Location Safety & Amenities', 'weight': 25.0},
                    {'name': 'Space & Layout', 'weight': 20.0},
                    {'name': 'Appreciation Potential', 'weight': 15.0},
                    {'name': 'Condition & Repairs', 'weight': 10.0}
                ]
            },
            {
                'name': 'Business Startup',
                'category': 'business',
                'description': 'Analyze different business models or niches according to capital required, market size, difficulty, and scalability.',
                'criteria': [
                    {'name': 'Initial Investment', 'weight': 25.0},
                    {'name': 'Market Demand', 'weight': 25.0},
                    {'name': 'Revenue Potential', 'weight': 20.0},
                    {'name': 'Technical Complexity', 'weight': 15.0},
                    {'name': 'Scalability', 'weight': 15.0}
                ]
            },
            {
                'name': 'Higher Education',
                'category': 'education',
                'description': 'Determine the best academic programs based on tuition fees, job prospects, university rank, and campus life.',
                'criteria': [
                    {'name': 'Total Cost', 'weight': 30.0},
                    {'name': 'Career Placement Rate', 'weight': 30.0},
                    {'name': 'Institution Reputation', 'weight': 20.0},
                    {'name': 'Location / Commute', 'weight': 20.0}
                ]
            }
        ]

        for temp in templates_data:
            dt, created = DecisionTemplate.objects.update_or_create(
                name=temp['name'],
                defaults={
                    'category': temp['category'],
                    'description': temp['description'],
                    'criteria': json.dumps(temp['criteria'])
                }
            )
            action_str = 'Created' if created else 'Updated'
            self.stdout.write(f"{action_str} template: {dt.name}")

        # 3. Seed a Demo Decision (Laptop purchase) for the Demo User
        decision, created = Decision.objects.get_or_create(
            user=demo_user,
            title='Which laptop should I buy?',
            defaults={
                'description': 'I need a premium laptop for software development, compilers, and local machine learning experimentation.',
                'category': 'technology',
                'status': 'completed',
                'importance': 'high'
            }
        )

        if created:
            # Add Criteria
            crit_price = Criterion.objects.create(decision=decision, name='Price', weight=25.0)
            crit_perf = Criterion.objects.create(decision=decision, name='Performance', weight=30.0)
            crit_batt = Criterion.objects.create(decision=decision, name='Battery Life', weight=20.0)
            crit_port = Criterion.objects.create(decision=decision, name='Portability', weight=15.0)
            crit_rel = Criterion.objects.create(decision=decision, name='Reliability', weight=10.0)

            # Add Options
            macbook = DecisionOption.objects.create(decision=decision, name='MacBook Pro 16"', description='M3 Max Chip, 36GB RAM, 1TB SSD', estimated_cost=3499.00)
            xps = DecisionOption.objects.create(decision=decision, name='Dell XPS 15', description='Intel Core i9, 32GB RAM, RTX 4060', estimated_cost=2199.00)
            thinkpad = DecisionOption.objects.create(decision=decision, name='Lenovo ThinkPad X1 Carbon', description='Intel Core i7, 32GB RAM, Intel Iris Xe', estimated_cost=1899.00)

            # Create Financial data
            FinancialData.objects.create(option=macbook, initial_cost=3499.00, monthly_cost=0.0, annual_cost=0.0, expected_income=0.0, expected_savings=100.0, maintenance_cost=50.0)
            FinancialData.objects.create(option=xps, initial_cost=2199.00, monthly_cost=0.0, annual_cost=0.0, expected_income=0.0, expected_savings=0.0, maintenance_cost=80.0)
            FinancialData.objects.create(option=thinkpad, initial_cost=1899.00, monthly_cost=0.0, annual_cost=0.0, expected_income=0.0, expected_savings=0.0, maintenance_cost=40.0)

            # Option Scores
            # MacBook
            OptionScore.objects.create(option=macbook, criterion=crit_price, score=4)  # High cost -> Low price score
            OptionScore.objects.create(option=macbook, criterion=crit_perf, score=10) # Premium M3 Max performance
            OptionScore.objects.create(option=macbook, criterion=crit_batt, score=9)  # Outstanding battery life
            OptionScore.objects.create(option=macbook, criterion=crit_port, score=7)  # Decent weight but solid
            OptionScore.objects.create(option=macbook, criterion=crit_rel, score=9)   # Outstanding reliability

            # Dell XPS
            OptionScore.objects.create(option=xps, criterion=crit_price, score=7)
            OptionScore.objects.create(option=xps, criterion=crit_perf, score=8)
            OptionScore.objects.create(option=xps, criterion=crit_batt, score=6)
            OptionScore.objects.create(option=xps, criterion=crit_port, score=7)
            OptionScore.objects.create(option=xps, criterion=crit_rel, score=7)

            # ThinkPad
            OptionScore.objects.create(option=thinkpad, criterion=crit_price, score=8)
            OptionScore.objects.create(option=thinkpad, criterion=crit_perf, score=7)
            OptionScore.objects.create(option=thinkpad, criterion=crit_batt, score=7)
            OptionScore.objects.create(option=thinkpad, criterion=crit_port, score=9)
            OptionScore.objects.create(option=thinkpad, criterion=crit_rel, score=8)

            # Add Pros & Cons
            ProCon.objects.create(option=macbook, is_pro=True, description='Outstanding battery life (up to 18 hours)')
            ProCon.objects.create(option=macbook, is_pro=True, description='Extremely quiet fan noise and excellent speakers')
            ProCon.objects.create(option=macbook, is_pro=False, description='Very expensive entry barrier and upgrade costs')

            ProCon.objects.create(option=xps, is_pro=True, description='Beautiful OLED touchscreen layout')
            ProCon.objects.create(option=xps, is_pro=False, description='Thermal throttling under intensive builds')

            ProCon.objects.create(option=thinkpad, is_pro=True, description='Industry-leading keyboard and lightweight chassis')
            ProCon.objects.create(option=thinkpad, is_pro=False, description='Average GPU performance for machine learning models')

            # Add Risk Assessments
            RiskAssessment.objects.create(option=macbook, risk_type='financial', probability=2, impact=4, mitigation='Use developer educational discount and opt-in for AppleCare+.')
            RiskAssessment.objects.create(option=xps, risk_type='technical', probability=3, impact=3, mitigation='Apply thermal paste adjustments or use cooling pads.')
            RiskAssessment.objects.create(option=thinkpad, risk_type='technical', probability=4, impact=4, mitigation='Rely on cloud notebooks (Colab/AWS) for complex training runs.')

            self.stdout.write(self.style.SUCCESS("Demo decision successfully seeded."))
