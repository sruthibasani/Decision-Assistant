import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const puppeteer = require('../frontend/node_modules/puppeteer-core');
import fs from 'fs';
import path from 'path';

const CHROME_PATH = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const BASE_URL = 'http://localhost:5173';

const DIRS = [
  path.resolve('screenshots/web'),
  path.resolve('screenshots/app'),
  path.resolve('Screen Shots/web'),
  path.resolve('Screen Shots/app')
];

for (const dir of DIRS) {
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

const mockWizardData = {
  title: 'Which laptop should I buy for ML development?',
  description: 'Evaluating flagship laptops based on machine learning compile speed, display fidelity, battery endurance, and developer ergonomics.',
  category: 'technology',
  importance: 'high',
  deadline: '2026-11-15',
  options: [
    {
      id: 1,
      name: 'MacBook Pro 16" M3 Max',
      description: '36GB Unified RAM, 1TB SSD, 16-Core CPU, 40-Core GPU',
      estimated_cost: 3499,
      scores: [
        { criterion_id: 1, score: 9 },
        { criterion_id: 2, score: 10 },
        { criterion_id: 3, score: 9 },
        { criterion_id: 4, score: 7 }
      ],
      pros_cons: [
        { id: 101, is_pro: true, description: 'Exceptional battery life up to 22h' },
        { id: 102, is_pro: true, description: 'Silent operation under full workload' },
        { id: 103, is_pro: false, description: 'Premium price barrier' }
      ],
      risks: [
        { id: 201, risk_type: 'financial', risk_score: 8, probability: 2, impact: 4, mitigation: 'Enroll in AppleCare+ and utilize corporate developer discount.' }
      ],
      financials: {
        initial_cost: 3499,
        monthly_cost: 0,
        annual_cost: 150,
        expected_income: 0,
        expected_savings: 600,
        maintenance_cost: 50
      }
    },
    {
      id: 2,
      name: 'Dell XPS 15 OLED',
      description: 'Intel Core i9 14th Gen, 32GB DDR5, RTX 4070 8GB, 1TB SSD',
      estimated_cost: 2299,
      scores: [
        { criterion_id: 1, score: 7 },
        { criterion_id: 2, score: 8 },
        { criterion_id: 3, score: 6 },
        { criterion_id: 4, score: 8 }
      ],
      pros_cons: [
        { id: 104, is_pro: true, description: 'Gorgeous 3.5K OLED touchscreen' },
        { id: 105, is_pro: true, description: 'Modular M.2 NVMe slots for expansion' },
        { id: 106, is_pro: false, description: 'Thermal throttling during extended builds' }
      ],
      risks: [
        { id: 202, risk_type: 'technical', risk_score: 9, probability: 3, impact: 3, mitigation: 'Use an active cooling dock for intensive model training.' }
      ],
      financials: {
        initial_cost: 2299,
        monthly_cost: 0,
        annual_cost: 100,
        expected_income: 0,
        expected_savings: 200,
        maintenance_cost: 80
      }
    },
    {
      id: 3,
      name: 'Lenovo ThinkPad X1 Carbon Gen 12',
      description: 'Intel Core Ultra 7 155H, 32GB RAM, 1TB NVMe, Intel Arc GPU',
      estimated_cost: 1899,
      scores: [
        { criterion_id: 1, score: 8 },
        { criterion_id: 2, score: 7 },
        { criterion_id: 3, score: 8 },
        { criterion_id: 4, score: 9 }
      ],
      pros_cons: [
        { id: 107, is_pro: true, description: 'Top-tier ergonomic keyboard' },
        { id: 108, is_pro: true, description: 'Featherweight 1.1kg carbon-fiber chassis' },
        { id: 109, is_pro: false, description: 'Integrated GPU lacks CUDA tensor cores' }
      ],
      risks: [
        { id: 203, risk_type: 'technical', risk_score: 12, probability: 4, impact: 3, mitigation: 'Offload heavy GPU training to remote cloud instances (AWS/Colab).' }
      ],
      financials: {
        initial_cost: 1899,
        monthly_cost: 0,
        annual_cost: 80,
        expected_income: 0,
        expected_savings: 150,
        maintenance_cost: 40
      }
    }
  ],
  criteria: [
    { id: 1, name: 'Price & Value', weight: 25 },
    { id: 2, name: 'Processing & GPU Speed', weight: 35 },
    { id: 3, name: 'Battery Endurance', weight: 25 },
    { id: 4, name: 'Portability & Build', weight: 15 }
  ]
};

const screens = [
  // 1. Splash & Onboarding
  {
    id: '01_splash_screen',
    title: 'Splash Screen',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setSplashActive(true);
      });
    }
  },
  {
    id: '02_onboarding_step1',
    title: 'Mobile Onboarding Step 1 - Overcome Paralysis',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setSplashActive(false);
        window.__DECISION_APP__.setOnboardingCompleted(false);
        window.__DECISION_APP__.setOnboardingStep(1);
      });
    }
  },
  {
    id: '03_onboarding_step2',
    title: 'Mobile Onboarding Step 2 - Weighted Scoring',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setSplashActive(false);
        window.__DECISION_APP__.setOnboardingCompleted(false);
        window.__DECISION_APP__.setOnboardingStep(2);
      });
    }
  },
  {
    id: '04_onboarding_step3',
    title: 'Mobile Onboarding Step 3 - AI Guidance',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setSplashActive(false);
        window.__DECISION_APP__.setOnboardingCompleted(false);
        window.__DECISION_APP__.setOnboardingStep(3);
      });
    }
  },

  // 2. Authentication & Landing
  {
    id: '05_landing_page',
    title: 'Landing Page',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setSplashActive(false);
        window.__DECISION_APP__.setOnboardingCompleted(true);
        window.__DECISION_APP__.setUser(null);
        window.__DECISION_APP__.setShowServerConfig(false);
        window.__DECISION_APP__.setChatOpen(false);
        window.__DECISION_APP__.setCurrentPage('landing');
      });
    }
  },
  {
    id: '06_login_screen',
    title: 'Login Screen',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setShowServerConfig(false);
        window.__DECISION_APP__.setCurrentPage('login');
      });
    }
  },
  {
    id: '07_server_configuration_modal',
    title: 'Server Configuration Modal',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('login');
        window.__DECISION_APP__.setShowServerConfig(true);
      });
    }
  },
  {
    id: '08_registration_screen',
    title: 'Registration Screen',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setShowServerConfig(false);
        window.__DECISION_APP__.setCurrentPage('register');
      });
    }
  },

  // 3. Authenticated User Flow
  {
    id: '09_dashboard',
    title: 'User Dashboard',
    action: async (page) => {
      await page.evaluate(async () => {
        window.__DECISION_APP__.setShowServerConfig(false);
        window.__DECISION_APP__.setChatOpen(false);
        window.__DECISION_APP__.setMobileMenuOpen(false);
        
        // Log in demo user
        const res = await fetch('http://127.0.0.1:8000/api/auth/login/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'demo@decisionassistant.com', password: 'DemoPassword123!' })
        });
        const data = await res.json();
        localStorage.setItem('decision_assistant_token', data.access);
        localStorage.setItem('decision_assistant_user', JSON.stringify(data.user));
        localStorage.setItem('decision_assistant_onboarding', 'completed');
        window.__DECISION_APP__.setUser(data.user);
        window.__DECISION_APP__.setSplashActive(false);
        window.__DECISION_APP__.setOnboardingCompleted(true);
        await window.__DECISION_APP__.loadData(data.user);
        window.__DECISION_APP__.setCurrentPage('dashboard');
      });
    }
  },
  {
    id: '10_mobile_drawer_navigation',
    title: 'Mobile Navigation Drawer',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('dashboard');
        window.__DECISION_APP__.setMobileMenuOpen(true);
      });
    }
  },

  // Wizard Steps 1 to 8
  {
    id: '11_wizard_step1_details',
    title: 'Wizard Step 1 - Decision Details',
    action: async (page) => {
      await page.evaluate((mock) => {
        window.__DECISION_APP__.setMobileMenuOpen(false);
        window.__DECISION_APP__.setWizardData(mock);
        window.__DECISION_APP__.setWizardStep(1);
        window.__DECISION_APP__.setCurrentPage('wizard');
      }, mockWizardData);
    }
  },
  {
    id: '12_wizard_step2_options',
    title: 'Wizard Step 2 - Options / Alternatives',
    action: async (page) => {
      await page.evaluate((mock) => {
        window.__DECISION_APP__.setWizardData(mock);
        window.__DECISION_APP__.setWizardStep(2);
      }, mockWizardData);
    }
  },
  {
    id: '13_wizard_step3_criteria',
    title: 'Wizard Step 3 - Criteria & Weights',
    action: async (page) => {
      await page.evaluate((mock) => {
        window.__DECISION_APP__.setWizardData(mock);
        window.__DECISION_APP__.setWizardStep(3);
      }, mockWizardData);
    }
  },
  {
    id: '14_wizard_step4_ratings',
    title: 'Wizard Step 4 - Option Ratings',
    action: async (page) => {
      await page.evaluate((mock) => {
        window.__DECISION_APP__.setWizardData(mock);
        window.__DECISION_APP__.setWizardStep(4);
      }, mockWizardData);
    }
  },
  {
    id: '15_wizard_step5_pros_cons',
    title: 'Wizard Step 5 - Pros & Cons Tradeoffs',
    action: async (page) => {
      await page.evaluate((mock) => {
        window.__DECISION_APP__.setWizardData(mock);
        window.__DECISION_APP__.setWizardStep(5);
      }, mockWizardData);
    }
  },
  {
    id: '16_wizard_step6_risk_analysis',
    title: 'Wizard Step 6 - Risk Assessment',
    action: async (page) => {
      await page.evaluate((mock) => {
        window.__DECISION_APP__.setWizardData(mock);
        window.__DECISION_APP__.setWizardStep(6);
      }, mockWizardData);
    }
  },
  {
    id: '17_wizard_step7_financial_impact',
    title: 'Wizard Step 7 - Financial Projections',
    action: async (page) => {
      await page.evaluate((mock) => {
        window.__DECISION_APP__.setWizardData(mock);
        window.__DECISION_APP__.setWizardStep(7);
      }, mockWizardData);
    }
  },
  {
    id: '18_wizard_step8_recommendation_summary',
    title: 'Wizard Step 8 - Final Summary & Finalize',
    action: async (page) => {
      await page.evaluate((mock) => {
        window.__DECISION_APP__.setWizardData(mock);
        window.__DECISION_APP__.setWizardStep(8);
      }, mockWizardData);
    }
  },

  // Decision Details & Recommendations
  {
    id: '19_decision_details_recommendation',
    title: 'Decision Details - Top Recommendation & Reasons',
    action: async (page) => {
      await page.evaluate(async () => {
        const token = localStorage.getItem('decision_assistant_token');
        const r = await fetch('http://127.0.0.1:8000/api/decisions/3/', {
          headers: { 'Authorization': 'Bearer ' + token }
        });
        const dec = await r.json();
        window.__DECISION_APP__.setSelectedDecision(dec);
        window.__DECISION_APP__.setCurrentPage('details');
      });
    }
  },
  {
    id: '20_decision_details_option_comparison',
    title: 'Decision Details - Compare Options Cards',
    action: async (page) => {
      await page.evaluate(async () => {
        const token = localStorage.getItem('decision_assistant_token');
        const r = await fetch('http://127.0.0.1:8000/api/decisions/3/', {
          headers: { 'Authorization': 'Bearer ' + token }
        });
        const dec = await r.json();
        window.__DECISION_APP__.setSelectedDecision(dec);
        window.__DECISION_APP__.setCurrentPage('details');
        const main = document.querySelector('main');
        if (main) main.scrollTop = 320;
      });
    }
  },
  {
    id: '21_what_if_scenario_simulator',
    title: 'What-If Scenario Simulator',
    action: async (page) => {
      await page.evaluate(async () => {
        const token = localStorage.getItem('decision_assistant_token');
        const r = await fetch('http://127.0.0.1:8000/api/decisions/3/', {
          headers: { 'Authorization': 'Bearer ' + token }
        });
        const dec = await r.json();
        const initWeights = {};
        if (dec && dec.criteria) {
          dec.criteria.forEach(c => { initWeights[c.id] = c.weight; });
          window.__DECISION_APP__.setScenarioWeights(initWeights);
          window.__DECISION_APP__.runWeightsSimulation(dec, initWeights);
        }
        window.__DECISION_APP__.setCurrentPage('what-if');
      });
    }
  },
  {
    id: '22_decision_history',
    title: 'Decision History',
    action: async (page) => {
      await page.evaluate(async () => {
        const userStr = localStorage.getItem('decision_assistant_user');
        if (userStr) {
          await window.__DECISION_APP__.loadData(JSON.parse(userStr));
        }
        window.__DECISION_APP__.setCurrentPage('history');
      });
    }
  },
  {
    id: '23_saved_comparisons',
    title: 'Saved Comparisons Matrix',
    action: async (page) => {
      await page.evaluate(async () => {
        const userStr = localStorage.getItem('decision_assistant_user');
        if (userStr) {
          await window.__DECISION_APP__.loadData(JSON.parse(userStr));
        }
        window.__DECISION_APP__.setCompareIds([1, 2, 3]);
        window.__DECISION_APP__.setCurrentPage('saved-comparisons');
      });
    }
  },
  {
    id: '24_reports_analytics',
    title: 'Platform Reports & Analytics',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('reports');
      });
    }
  },
  {
    id: '25_insights_workload',
    title: 'Insights & Workload Analytics',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('insights');
      });
    }
  },
  {
    id: '26_ai_chatbot_assistant',
    title: 'AI Decision Chatbot Assistant',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('dashboard');
        window.__DECISION_APP__.setChatOpen(true);
      });
    }
  },
  {
    id: '27_user_profile',
    title: 'User Profile',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setChatOpen(false);
        window.__DECISION_APP__.setCurrentPage('profile');
      });
    }
  },
  {
    id: '28_user_settings',
    title: 'User Settings',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('settings');
      });
    }
  },
  {
    id: '29_user_notifications',
    title: 'Notifications Center',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('notifications');
      });
    }
  },

  // 4. Admin Management Modules
  {
    id: '30_admin_dashboard',
    title: 'Admin Dashboard Overview',
    action: async (page) => {
      await page.evaluate(async () => {
        window.__DECISION_APP__.setChatOpen(false);
        window.__DECISION_APP__.setMobileMenuOpen(false);
        
        // Log in admin
        const res = await fetch('http://127.0.0.1:8000/api/auth/login/', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'admin@gmail.com', password: 'admin' })
        });
        const data = await res.json();
        localStorage.setItem('decision_assistant_token', data.access);
        localStorage.setItem('decision_assistant_user', JSON.stringify(data.user));
        window.__DECISION_APP__.setUser(data.user);
        await window.__DECISION_APP__.loadAdminData();
        window.__DECISION_APP__.setCurrentPage('admin');
      });
    }
  },
  {
    id: '31_admin_user_management',
    title: 'Admin User Management',
    action: async (page) => {
      await page.evaluate(async () => {
        await window.__DECISION_APP__.loadAdminData();
        window.__DECISION_APP__.setCurrentPage('users-manage');
      });
    }
  },
  {
    id: '32_admin_decisions_management',
    title: 'Admin Decisions Directory',
    action: async (page) => {
      await page.evaluate(async () => {
        const userStr = localStorage.getItem('decision_assistant_user');
        if (userStr) {
          await window.__DECISION_APP__.loadData(JSON.parse(userStr));
        }
        window.__DECISION_APP__.setCurrentPage('decisions-manage');
      });
    }
  },
  {
    id: '33_admin_categories_management',
    title: 'Admin Category Management',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('categories-manage');
      });
    }
  },
  {
    id: '34_admin_templates_management',
    title: 'Admin Decision Templates',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('templates-manage');
      });
    }
  },
  {
    id: '35_admin_reports_management',
    title: 'Admin Reports & Metrics',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('reports-manage');
      });
    }
  },
  {
    id: '36_admin_system_analytics',
    title: 'Admin System Analytics',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('system-analytics');
      });
    }
  },
  {
    id: '37_admin_ai_assistant_logs',
    title: 'Admin AI Logs',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('ai-logs');
      });
    }
  },
  {
    id: '38_admin_activity_logs',
    title: 'Admin Activity & Audit Logs',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('activity-logs');
      });
    }
  },
  {
    id: '39_admin_backup_restore',
    title: 'Admin Backup & Restore',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('backup-restore');
      });
    }
  },
  {
    id: '40_admin_settings',
    title: 'Admin System Settings',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('settings-admin');
      });
    }
  },
  {
    id: '41_admin_notifications',
    title: 'Admin Announcement Center',
    action: async (page) => {
      await page.evaluate(() => {
        window.__DECISION_APP__.setCurrentPage('notifications-admin');
      });
    }
  }
];

async function run() {
  console.log('Launching Chrome from:', CHROME_PATH);
  const browser = await puppeteer.launch({
    executablePath: CHROME_PATH,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-web-security'
    ]
  });

  const page = await browser.newPage();
  page.on('pageerror', err => console.error('  [BROWSER ERROR]:', err.message));

  // Reset scroll helper
  const resetScroll = async () => {
    await page.evaluate(() => {
      window.scrollTo(0, 0);
      const main = document.querySelector('main');
      if (main) main.scrollTop = 0;
    });
  };

  // ----------------------------------------------------
  // PART 1: DESKTOP WEB APPLICATION SCREENSHOTS (1440x900)
  // ----------------------------------------------------
  console.log('\n======================================================');
  console.log('>>> CAPTURING DESKTOP WEB APPLICATION SCREENSHOTS');
  console.log('======================================================\n');
  
  await page.setViewport({ width: 1440, height: 900, deviceScaleFactor: 2 });
  await page.goto(BASE_URL, { waitUntil: 'networkidle0' });

  for (const item of screens) {
    if (item.id === '10_mobile_drawer_navigation') continue;

    console.log(`[WEB] Capturing: ${item.id} - ${item.title}...`);
    try {
      await resetScroll();
      await item.action(page);
      await new Promise(r => setTimeout(r, 450));
      
      const filename = `${item.id}.png`;
      const webPath1 = path.join('screenshots/web', filename);
      const webPath2 = path.join('Screen Shots/web', filename);

      await page.screenshot({ path: webPath1, fullPage: false });
      fs.copyFileSync(webPath1, webPath2);
      console.log(`  ✓ Saved to ${webPath1} & ${webPath2}`);
    } catch (err) {
      console.error(`  ✗ Error capturing ${item.id}:`, err.message);
    }
  }

  // ----------------------------------------------------
  // PART 2: MOBILE APP APPLICATION SCREENSHOTS (412x915, Android View)
  // ----------------------------------------------------
  console.log('\n======================================================');
  console.log('>>> CAPTURING MOBILE APP APPLICATION SCREENSHOTS');
  console.log('======================================================\n');

  await page.setViewport({
    width: 412,
    height: 915,
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  });
  await page.goto(BASE_URL, { waitUntil: 'networkidle0' });

  for (const item of screens) {
    console.log(`[APP] Capturing: ${item.id} - ${item.title}...`);
    try {
      await resetScroll();
      await item.action(page);
      await new Promise(r => setTimeout(r, 450));
      
      const filename = `${item.id}.png`;
      const appPath1 = path.join('screenshots/app', filename);
      const appPath2 = path.join('Screen Shots/app', filename);

      await page.screenshot({ path: appPath1, fullPage: false });
      fs.copyFileSync(appPath1, appPath2);
      console.log(`  ✓ Saved to ${appPath1} & ${appPath2}`);
    } catch (err) {
      console.error(`  ✗ Error capturing ${item.id}:`, err.message);
    }
  }

  await browser.close();
  console.log('\n======================================================');
  console.log('>>> ALL SCREENSHOTS CAPTURED SUCCESSFULLY!');
  console.log('======================================================\n');
}

run().catch(console.error);
