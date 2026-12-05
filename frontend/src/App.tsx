import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  Compass, Plus, LayoutDashboard, History, BarChart3, User, 
  LogOut, ChevronRight, CheckCircle2, 
  AlertTriangle, BrainCircuit, ArrowLeftRight, 
  Trash2, Sparkles, X, PlusCircle, ArrowRight,
  ChevronLeft, WifiOff, ShieldCheck, Bell, Settings, Bot, Folder, PlayCircle, Menu,
  Zap, RefreshCw, Globe
} from 'lucide-react';
import { 
  decisionService, authService, templateService, aiService, adminService,
  getBaseUrl, setCustomApiServer
} from './services/api';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, LineChart, Line, XAxis, YAxis, CartesianGrid, Legend, BarChart, Bar } from 'recharts';
import AIChatWindow from './components/ai/AIChatWindow';


// Categories list
const CATEGORIES = [
  { value: 'career', label: 'Career', color: 'bg-blue-100 text-blue-700' },
  { value: 'finance', label: 'Finance', color: 'bg-green-100 text-green-700' },
  { value: 'education', label: 'Education', color: 'bg-purple-100 text-purple-700' },
  { value: 'personal', label: 'Personal', color: 'bg-pink-100 text-pink-700' },
  { value: 'technology', label: 'Technology', color: 'bg-amber-100 text-amber-700' },
  { value: 'business', label: 'Business', color: 'bg-indigo-100 text-indigo-700' },
  { value: 'lifestyle', label: 'Lifestyle', color: 'bg-teal-100 text-teal-700' },
  { value: 'relationships', label: 'Relationships', color: 'bg-rose-100 text-rose-700' },
  { value: 'other', label: 'Other', color: 'bg-neutral-100 text-neutral-700' }
];

export default function App() {
  // Splash & Onboarding States
  const [splashActive, setSplashActive] = useState<boolean>(true);
  const [onboardingCompleted, setOnboardingCompleted] = useState<boolean>(false);
  const [onboardingStep, setOnboardingStep] = useState<number>(1);
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [chatOpen, setChatOpen] = useState<boolean>(false);


  // Navigation & Auth States
  const [user, setUser] = useState<any>(null);
  const [currentPage, setCurrentPage] = useState<string>('landing'); // landing, login, register, dashboard, wizard, history, insights, profile, admin, details
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authConfirmPassword, setAuthConfirmPassword] = useState('');
  const [authError, setAuthError] = useState('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  
  // Cloudflare & Server Settings State (HomeCare+ style)
  const [showServerConfig, setShowServerConfig] = useState<boolean>(false);
  const [serverUrl, setServerUrl] = useState<string>(() => getBaseUrl());
  const [testStatus, setTestStatus] = useState<'idle' | 'testing' | 'success' | 'failed'>('idle');
  const [testMessage, setTestMessage] = useState<string>('');

  // Dashboard & Decisions Data States
  const [decisions, setDecisions] = useState<any[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [selectedDecision, setSelectedDecision] = useState<any>(null);

  const [adminData, setAdminData] = useState<any>(null);
  const [adminUsers, setAdminUsers] = useState<any[]>([]);
  const [adminUserSummary, setAdminUserSummary] = useState<any>(null);
  const [adminCategories, setAdminCategories] = useState<any[]>([
    { id: 1, name: 'Career', count: 9 },
    { id: 2, name: 'Financial', count: 7 },
    { id: 3, name: 'Personal', count: 5 },
    { id: 4, name: 'Health', count: 2 },
    { id: 5, name: 'Other', count: 1 }
  ]);
  const [adminBackups, setAdminBackups] = useState<any[]>([
    { id: 1, file: 'backup_2026_08_10.sql', size: '14.2 MB', date: 'Today, 2:30 PM' },
    { id: 2, file: 'backup_2026_08_01.sql', size: '13.8 MB', date: 'Aug 1, 2026' }
  ]);

  // Modal and CRUD form states
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState<any>(null);
  const [userForm, setUserForm] = useState({ name: '', email: '', role: 'user', status: 'Active' });

  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<any>(null);
  const [categoryForm, setCategoryForm] = useState({ name: '' });

  const [templateModalOpen, setTemplateModalOpen] = useState(false);
  const [templateForm, setTemplateForm] = useState({ name: '', category: 'career', description: '' });
  const [apiUrlInput, setApiUrlInput] = useState(localStorage.getItem('backend_api_url') || 'http://127.0.0.1:8000');

  // CRUD Handlers
  const saveUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingUser) {
      setAdminUsers(prev => prev.map(u => u.id === editingUser.id ? { ...u, ...userForm } : u));
      showToast("User updated successfully!");
    } else {
      setAdminUsers(prev => [...prev, { id: Date.now(), ...userForm }]);
      showToast("User created successfully!");
    }
    setUserModalOpen(false);
    setEditingUser(null);
  };

  const saveCategory = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingCategory) {
      setAdminCategories(prev => prev.map(c => c.id === editingCategory.id ? { ...c, ...categoryForm } : c));
      showToast("Category updated!");
    } else {
      setAdminCategories(prev => [...prev, { id: Date.now(), name: categoryForm.name, count: 0 }]);
      showToast("Category added!");
    }
    setCategoryModalOpen(false);
    setEditingCategory(null);
  };

  const deleteCategory = (id: number) => {
    setAdminCategories(prev => prev.filter(c => c.id !== id));
    showToast("Category deleted!");
  };

  const saveTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    const newT = {
      id: Date.now(),
      name: templateForm.name,
      category: templateForm.category,
      description: templateForm.description,
      criteria: JSON.stringify([{ name: 'Cost', weight: 40 }, { name: 'Quality', weight: 60 }])
    };
    setTemplates(prev => [...prev, newT]);
    showToast("Template created!");
    setTemplateModalOpen(false);
  };

  const deleteTemplate = (id: number) => {
    setTemplates(prev => prev.filter(t => t.id !== id));
    showToast("Template deleted!");
  };

  const triggerBackup = () => {
    const newBackup = {
      id: Date.now(),
      file: `backup_${new Date().toISOString().slice(0, 10).replace(/-/g, '_')}.sql`,
      size: '14.5 MB',
      date: new Date().toLocaleDateString(undefined, { hour: '2-digit', minute: '2-digit' })
    };
    setAdminBackups(prev => [newBackup, ...prev]);
    showToast("Backup created successfully!");
  };

  const deleteBackup = (id: number) => {
    setAdminBackups(prev => prev.filter(b => b.id !== id));
    showToast("Backup file deleted!");
  };

  // Wizard Stepper State
  const [wizardStep, setWizardStep] = useState<number>(1);
  const [wizardData, setWizardData] = useState<any>({
    title: '',
    description: '',
    category: 'career',
    importance: 'medium',
    deadline: '',
    options: [] as any[],
    criteria: [] as any[],
  });

  // Mobile layout helpers
  const [activeComparisonIndex, setActiveComparisonIndex] = useState(0);

  // Modals / Helpers
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiChatHistory, setAiChatHistory] = useState<any[]>([]);
  const [aiLoading, setAiLoading] = useState(false);
  const [toast, setToast] = useState<{message: string, type: 'success'|'error'|'info'} | null>(null);

  // New decision input fields inside wizard
  const [newOptionName, setNewOptionName] = useState('');
  const [newOptionDesc, setNewOptionDesc] = useState('');
  const [newOptionCost, setNewOptionCost] = useState('');
  const [newCritName, setNewCritName] = useState('');
  const [newCritWeight, setNewCritWeight] = useState('20');
  const [newProConText, setNewProConText] = useState('');
  const [newProConIsPro, setNewProConIsPro] = useState(true);
  const [activeOptionIndex, setActiveOptionIndex] = useState(0);

  // Risk & Financial inputs inside wizard
  const [riskType, setRiskType] = useState('financial');
  const [riskProb, setRiskProb] = useState(3);
  const [riskImp, setRiskImp] = useState(3);
  const [riskMitigation, setRiskMitigation] = useState('');
  const [financialInputs, setFinancialInputs] = useState({
    initial_cost: '0',
    monthly_cost: '0',
    annual_cost: '0',
    expected_income: '0',
    expected_savings: '0',
    maintenance_cost: '0'
  });

  // What If? Scenario States
  const [scenarioWeights, setScenarioWeights] = useState<any>({});
  const [scenarioResults, setScenarioResults] = useState<any>(null);

  const runWeightsSimulation = (decision: any, weights: any) => {
    const totalW = Number(Object.values(weights).reduce((acc: any, val: any) => Number(acc) + Number(val), 0)) || 1;
    const scores = decision.options.map((opt: any) => {
      let sum = 0;
      decision.criteria.forEach((crit: any) => {
        const match = opt.scores.find((s: any) => s.criterion_id === crit.id);
        const val = match ? match.score : 5;
        const w = Number(weights[crit.id]) || 0;
        sum += val * (w / totalW);
      });
      return {
        id: opt.id,
        name: opt.name,
        score: Math.round(sum * 10 * 10) / 10
      };
    });
    scores.sort((a: any, b: any) => b.score - a.score);
    setScenarioResults({
      decisionId: decision.id,
      criteria: decision.criteria,
      options: scores,
      winner: scores[0]
    });
  };

  const [compareIds, setCompareIds] = useState<number[]>([]);

  const getDynamicInsights = () => {
    const total = decisions.length;
    const completed = decisions.filter((d: any) => d.status === 'completed').length;
    const inProgress = decisions.filter((d: any) => d.status === 'in_progress' || d.status === 'draft').length;
    
    const counts: any = {};
    decisions.forEach((d: any) => {
      counts[d.category] = (counts[d.category] || 0) + 1;
    });
    
    const categoriesData = Object.keys(counts).map(key => ({
      name: key.charAt(0).toUpperCase() + key.slice(1),
      value: counts[key]
    }));
    
    // Average score
    const completedDecisions = decisions.filter((d: any) => d.status === 'completed' && d.recommendation);
    const avgScore = completedDecisions.length > 0
      ? Math.round(completedDecisions.reduce((acc: number, d: any) => acc + (d.recommendation?.overall_score || 0), 0) / completedDecisions.length)
      : 74;

    // Top Category
    let topCat = 'None';
    let maxVal = 0;
    categoriesData.forEach(item => {
      if (item.value > maxVal) {
        maxVal = item.value;
        topCat = item.name;
      }
    });

    return {
      total_decisions: total,
      completed_decisions: completed,
      in_progress: inProgress,
      average_score: avgScore,
      top_category: topCat,
      categories_data: categoriesData.length > 0 ? categoriesData : [
        { name: 'Career', value: 0 },
        { name: 'Financial', value: 0 },
        { name: 'Personal', value: 0 }
      ]
    };
  };

  // Load initial templates, session, online listners
  useEffect(() => {
    // 1. Splash Screen timeout
    const splashTimer = setTimeout(() => {
      setSplashActive(false);
    }, 2500);

    // 2. Onboarding check
    const onboard = localStorage.getItem('decision_assistant_onboarding');
    if (onboard === 'completed') {
      setOnboardingCompleted(true);
    }

    // 3. User session check
    const savedUser = localStorage.getItem('decision_assistant_user');
    let currentUser = null;
    if (savedUser) {
      currentUser = JSON.parse(savedUser);
      setUser(currentUser);
      setCurrentPage('dashboard');
    }

    // 4. Network status listeners
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    loadData(currentUser);

    return () => {
      clearTimeout(splashTimer);
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    (window as any).__DECISION_APP__ = {
      setCurrentPage,
      setSplashActive,
      setOnboardingCompleted,
      setOnboardingStep,
      setShowServerConfig,
      setChatOpen,
      setSelectedDecision,
      setUser,
      setWizardStep,
      setWizardData,
      setScenarioWeights,
      setScenarioResults,
      setCompareIds,
      runWeightsSimulation,
      loadData,
      loadAdminData,
      decisions,
      adminData,
      setMobileMenuOpen
    };
  });

  const loadAdminData = async () => {
    try {
      const aRes = await adminService.getDashboard();
      setAdminData(aRes.data);
    } catch (e) {
      console.warn("Could not refresh admin dashboard:", e);
    }
    try {
      const uRes = await adminService.getUsers();
      // Backend returns { users: [...], summary: {...} }; mock mode also returns same shape
      const payload = uRes.data;
      if (payload && Array.isArray(payload.users)) {
        setAdminUsers(payload.users);
        setAdminUserSummary(payload.summary);
      } else if (Array.isArray(payload)) {
        // Fallback: plain array
        setAdminUsers(payload);
      }
    } catch (ue) {
      console.warn("Could not load users list:", ue);
    }
  };

  const handleTestConnection = async () => {
    setTestStatus('testing');
    setTestMessage('Connecting to backend server / Cloudflare tunnel...');
    const raw = serverUrl.trim().replace(/\/+$/, '');
    const cleanBase = raw.endsWith('/api') ? raw.slice(0, -4) : raw;

    try {
      const res = await axios.get(`${cleanBase}/api/ai/conversations/`, {
        timeout: 7000
      });
      if (!String(res.headers['content-type'] || '').includes('application/json')) {
        throw new Error('The URL returned a web page instead of the backend API.');
      }
      setTestStatus('success');
      setTestMessage(`Connected successfully! Server is online and reachable (HTTP ${res.status}).`);
      setCustomApiServer(cleanBase);
    } catch (err: any) {
      if (String(err.response?.headers?.['content-type'] || '').includes('application/json')) {
        setTestStatus('success');
        setTestMessage(`Connected to server! (Responded with status ${err.response.status}). Ready for real-time authentication.`);
        setCustomApiServer(cleanBase);
      } else if (err.response) {
        setTestStatus('failed');
        setTestMessage(`The URL returned a web page (HTTP ${err.response.status}), not the backend API. For this PC, use http://localhost:8000.`);
      } else {
        setTestStatus('failed');
        setTestMessage(`Cannot reach backend API at ${cleanBase}. For this PC, use http://localhost:8000.`);
      }
    }
  };

  const handleAutoDetectServer = async () => {
    setTestStatus('testing');
    setTestMessage('Scanning network for Decision Assistant server...');

    const currentHost = typeof window !== 'undefined' && window.location?.hostname ? window.location.hostname : '';
    const dynamicHostCandidate = (currentHost && currentHost !== 'localhost' && currentHost !== '127.0.0.1') 
      ? `http://${currentHost}:8000` 
      : '';

    const priorityCandidates = [
      serverUrl ? serverUrl.trim().replace(/\/+$/, '').replace(/\/api$/, '') : '',
      dynamicHostCandidate,
      'http://10.0.2.2:8000', // Standard Android emulator host loopback
      'http://localhost:8000',
      'http://127.0.0.1:8000',
    ].filter(Boolean);

    const testCandidate = async (baseUrl: string): Promise<string> => {
      const cleanBase = baseUrl.replace(/\/+$/, '').replace(/\/api$/, '');
      try {
        const res = await axios.get(`${cleanBase}/api/templates/`, { timeout: 3000 });
        if (res.status >= 200 && res.status < 500) {
          return cleanBase;
        }
      } catch (err: any) {
        if (err.response && err.response.status < 500) {
          return cleanBase;
        }
      }
      throw new Error(`Failed: ${baseUrl}`);
    };

    for (const cand of priorityCandidates) {
      try {
        const winner = await testCandidate(cand);
        if (winner) {
          setServerUrl(winner);
          setCustomApiServer(winner);
          setTestStatus('success');
          setTestMessage(`Auto-detected live backend server at ${winner}!`);
          return;
        }
      } catch (e) {
        // continue
      }
    }

    setTestStatus('failed');
    setTestMessage('Could not reach backend automatically. Please enter your Cloudflare Tunnel URL (e.g. https://xxx.trycloudflare.com).');
  };

  const handleSaveServer = () => {
    const target = serverUrl.trim();
    if (target) {
      setCustomApiServer(target);
      setAuthError('');
      setShowServerConfig(false);
      showToast('Cloudflare / Server settings applied!');
    }
  };

  const handleResetServer = () => {
    setCustomApiServer('');
    setServerUrl(getBaseUrl());
    setTestStatus('idle');
    setTestMessage('');
    showToast('Reset to default API server settings.');
  };

  const loadData = async (userObj?: any) => {
    const currentUser = userObj || user;
    try {
      const dRes = await decisionService.getAll();
      setDecisions(dRes.data);
      const tRes = await templateService.getAll();
      setTemplates(tRes.data);
      if (currentUser && currentUser.role === 'admin') {
        await loadAdminData();
      }
    } catch (e) {
      console.warn("Could not load decisions from backend:", e);
    }
  };

  const completeOnboarding = () => {
    localStorage.setItem('decision_assistant_onboarding', 'completed');
    setOnboardingCompleted(true);
    setCurrentPage('login');
  };

  const showToast = (message: string, type: 'success'|'error'|'info' = 'success') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  // Auto-refresh admin data every 30 seconds when on an admin page
  useEffect(() => {
    if (!user || user.role !== 'admin') return;
    const adminPages = ['admin', 'users-manage', 'decisions-manage', 'system-analytics', 'reports-manage'];
    if (!adminPages.includes(currentPage)) return;

    const interval = setInterval(() => {
      loadAdminData();
    }, 30000);

    return () => clearInterval(interval);
  }, [user, currentPage]);

  // Auth Handlers
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (!authEmail || !authPassword) {
      setAuthError('Please fill in all fields.');
      return;
    }
    try {
      const res = await authService.login(authEmail, authPassword);
      setUser(res.data.user);
      setCurrentPage(res.data.user.role === 'admin' ? 'admin' : 'dashboard');
      showToast('Logged in successfully!');
      loadData(res.data.user);
    } catch (err: any) {
      console.error(err);
      if (!err.response) {
        setAuthError(`Cannot reach server at (${getBaseUrl()}). Tap the Settings symbol in the top-right to configure your Cloudflare URL or backend IP.`);
      } else if (err.response?.data?.detail) {
        setAuthError(err.response.data.detail);
      } else if (err.response?.data?.non_field_errors) {
        setAuthError(err.response.data.non_field_errors[0]);
      } else {
        setAuthError('Invalid credentials. Please check your email and password.');
      }
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    if (authPassword !== authConfirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    try {
      const res = await authService.register({
        email: authEmail,
        full_name: authName,
        password: authPassword,
        confirm_password: authConfirmPassword
      });
      setUser(res.data.user);
      setCurrentPage('dashboard');
      showToast('Account created successfully!');
      loadData();
    } catch (err: any) {
      if (!err.response) {
        setAuthError(`Cannot connect to server at (${getBaseUrl()}). Tap the Settings symbol to configure your Cloudflare Tunnel URL.`);
      } else if (err.response?.data?.email) {
        setAuthError(Array.isArray(err.response.data.email) ? err.response.data.email[0] : err.response.data.email);
      } else {
        setAuthError('Failed to create account. Please check your details.');
      }
    }
  };

  const handleLogout = () => {
    authService.logout();
    setUser(null);
    setCurrentPage('landing');
    showToast('Logged out successfully.');
  };

  // Wizard Flow Handlers
  const startNewDecision = () => {
    setWizardStep(1);
    setWizardData({
      title: '',
      description: '',
      category: 'career',
      importance: 'medium',
      deadline: '',
      options: [],
      criteria: []
    });
    setActiveOptionIndex(0);
    setCurrentPage('wizard');
  };



  const addOption = () => {
    if (!newOptionName.trim()) return;
    const newOpt = {
      id: Date.now(),
      name: newOptionName,
      description: newOptionDesc,
      estimated_cost: parseFloat(newOptionCost) || 0,
      scores: wizardData.criteria.map((c: any) => ({ criterion_id: c.id, score: 5 })),
      pros_cons: [],
      risks: [],
      financials: { initial_cost: parseFloat(newOptionCost) || 0, monthly_cost: 0, annual_cost: 0, expected_income: 0, expected_savings: 0, maintenance_cost: 0 }
    };
    setWizardData({
      ...wizardData,
      options: [...wizardData.options, newOpt]
    });
    setNewOptionName('');
    setNewOptionDesc('');
    setNewOptionCost('');
  };

  const addCriterion = () => {
    if (!newCritName.trim()) return;
    const newCrit = {
      id: Date.now(),
      name: newCritName,
      weight: parseFloat(newCritWeight) || 20
    };
    const updatedOptions = wizardData.options.map((opt: any) => ({
      ...opt,
      scores: [...opt.scores, { criterion_id: newCrit.id, score: 5 }]
    }));
    setWizardData({
      ...wizardData,
      criteria: [...wizardData.criteria, newCrit],
      options: updatedOptions
    });
    setNewCritName('');
  };

  const updateScore = (optId: number, critId: number, val: number) => {
    const updatedOptions = wizardData.options.map((opt: any) => {
      if (opt.id === optId) {
        const scores = opt.scores.map((s: any) => 
          s.criterion_id === critId ? { ...s, score: val } : s
        );
        return { ...opt, scores };
      }
      return opt;
    });
    setWizardData({ ...wizardData, options: updatedOptions });
  };

  const addProCon = () => {
    if (!newProConText.trim()) return;
    const updatedOptions = [...wizardData.options];
    updatedOptions[activeOptionIndex].pros_cons.push({
      id: Date.now(),
      is_pro: newProConIsPro,
      description: newProConText
    });
    setWizardData({ ...wizardData, options: updatedOptions });
    setNewProConText('');
  };

  const addRisk = () => {
    const updatedOptions = [...wizardData.options];
    const score = riskProb * riskImp;
    let level = 'medium';
    if (score <= 4) level = 'very_low';
    else if (score <= 8) level = 'low';
    else if (score <= 12) level = 'medium';
    else if (score <= 19) level = 'high';
    else level = 'very_high';

    updatedOptions[activeOptionIndex].risks.push({
      id: Date.now(),
      risk_type: riskType,
      risk_level: level,
      probability: riskProb,
      impact: riskImp,
      risk_score: score,
      mitigation: riskMitigation
    });
    setWizardData({ ...wizardData, options: updatedOptions });
    setRiskMitigation('');
  };

  const applyFinancials = (advanceToStep8: boolean = false) => {
    if (!wizardData.options || wizardData.options.length === 0) {
      if (advanceToStep8) setWizardStep(8);
      return;
    }
    const safeIndex = Math.min(Math.max(0, activeOptionIndex), wizardData.options.length - 1);
    const updatedOptions = [...wizardData.options];
    const finObj = {
      initial_cost: parseFloat(financialInputs.initial_cost) || 0,
      monthly_cost: parseFloat(financialInputs.monthly_cost) || 0,
      annual_cost: parseFloat(financialInputs.annual_cost) || 0,
      expected_income: parseFloat(financialInputs.expected_income) || 0,
      expected_savings: parseFloat(financialInputs.expected_savings) || 0,
      maintenance_cost: parseFloat(financialInputs.maintenance_cost) || 0
    };
    updatedOptions[safeIndex] = {
      ...updatedOptions[safeIndex],
      financials: finObj
    };
    setWizardData({ ...wizardData, options: updatedOptions });
    showToast(`Financials saved for ${updatedOptions[safeIndex].name}!`);
    if (advanceToStep8) {
      setWizardStep(8);
    }
  };

  const saveAndCalculateDecision = async () => {
    try {
      const decPayload: any = {
        title: wizardData.title?.trim() || 'Untitled Decision',
        description: wizardData.description?.trim() || '',
        category: wizardData.category || 'career',
        importance: wizardData.importance || 'medium',
      };
      if (wizardData.deadline && wizardData.deadline.trim()) {
        decPayload.deadline = wizardData.deadline.trim();
      } else {
        decPayload.deadline = null;
      }

      const decRes = await decisionService.create(decPayload);
      const decId = decRes.data.id;

      const savedOptionsMap: Record<string, number> = {};
      for (const opt of wizardData.options) {
        const optRes = await decisionService.addOption(decId, {
          name: opt.name?.trim() || 'Option',
          description: opt.description?.trim() || '',
          estimated_cost: parseFloat(opt.estimated_cost) || 0
        });
        const optId = optRes.data.id;
        savedOptionsMap[opt.id] = optId;
        savedOptionsMap[opt.name] = optId;

        for (const pc of (opt.pros_cons || [])) {
          if (pc.description && pc.description.trim()) {
            await decisionService.addProCon(decId, {
              option_id: optId,
              is_pro: Boolean(pc.is_pro),
              description: pc.description.trim()
            });
          }
        }

        for (const r of (opt.risks || [])) {
          await decisionService.addRisk(decId, {
            option_id: optId,
            risk_type: r.risk_type || 'financial',
            probability: Number(r.probability) || 3,
            impact: Number(r.impact) || 3,
            mitigation: r.mitigation?.trim() || ''
          });
        }

        if (opt.financials) {
          await decisionService.saveFinancials(decId, {
            option_id: optId,
            initial_cost: parseFloat(opt.financials.initial_cost) || 0,
            monthly_cost: parseFloat(opt.financials.monthly_cost) || 0,
            annual_cost: parseFloat(opt.financials.annual_cost) || 0,
            expected_income: parseFloat(opt.financials.expected_income) || 0,
            expected_savings: parseFloat(opt.financials.expected_savings) || 0,
            maintenance_cost: parseFloat(opt.financials.maintenance_cost) || 0
          });
        }
      }

      const critMapping: any = {};
      for (const c of wizardData.criteria) {
        const critRes = await decisionService.addCriterion(decId, {
          name: c.name?.trim() || 'Criterion',
          weight: parseFloat(c.weight) || 20
        });
        critMapping[c.name] = critRes.data.id;
        critMapping[c.id] = critRes.data.id;
      }

      const scoresPayload: any[] = [];
      wizardData.options.forEach((opt: any) => {
        const savedOptId = savedOptionsMap[opt.id] || savedOptionsMap[opt.name];
        (opt.scores || []).forEach((s: any) => {
          const critName = wizardData.criteria.find((c: any) => c.id === s.criterion_id)?.name;
          const savedCritId = critMapping[s.criterion_id] || (critName ? critMapping[critName] : s.criterion_id);
          if (savedOptId && savedCritId) {
            scoresPayload.push({
              option_id: savedOptId,
              criterion_id: savedCritId,
              score: Number(s.score) || 5
            });
          }
        });
      });
      if (scoresPayload.length > 0) {
        await decisionService.saveScores(decId, scoresPayload);
      }

      const recRes = await decisionService.getRecommendation(decId);
      
      showToast('Decision saved and recommendation calculated!');
      loadData();
      
      const detailRes = await decisionService.getOne(decId);
      setSelectedDecision({ ...detailRes.data, recommendation: recRes.data });
      setCurrentPage('details');
    } catch (e: any) {
      console.error('Failed to save decision:', e);
      let errMsg = 'Failed to save decision to backend server.';
      if (e.response?.data) {
        const data = e.response.data;
        if (typeof data === 'string') {
          errMsg = data;
        } else if (data.error) {
          errMsg = data.error;
        } else if (data.detail) {
          errMsg = data.detail;
        } else if (typeof data === 'object') {
          const firstKey = Object.keys(data)[0];
          const firstVal = data[firstKey];
          if (Array.isArray(firstVal) && firstVal.length > 0) {
            errMsg = `${firstKey}: ${firstVal[0]}`;
          } else if (typeof firstVal === 'string') {
            errMsg = `${firstKey}: ${firstVal}`;
          } else {
            errMsg = JSON.stringify(data);
          }
        }
      } else if (e.message) {
        errMsg = e.message;
      }
      showToast(errMsg, 'error');
    }
  };



  const deleteDecision = async (id: number) => {
    if (confirm('Are you sure you want to delete this decision?')) {
      await decisionService.delete(id);
      showToast('Decision deleted.');
      loadData();
      if (selectedDecision && selectedDecision.id === id) {
        setCurrentPage('dashboard');
      }
    }
  };

  const sendAiMessage = async () => {
    if (!aiQuestion.trim()) return;
    const userMsg = { sender: 'user', text: aiQuestion };
    setAiChatHistory(prev => [...prev, userMsg]);
    setAiQuestion('');
    setAiLoading(true);

    try {
      const res = await aiService.ask(selectedDecision?.id || decisions[0]?.id || 1, aiQuestion);
      setAiChatHistory(prev => [...prev, { sender: 'ai', text: res.data.answer }]);
    } catch (e) {
      setAiChatHistory(prev => [...prev, { sender: 'ai', text: "I'm currently running offline. Changing weights shifts recommendations." }]);
    } finally {
      setAiLoading(false);
    }
  };

  // RENDER APP CHANNELS (Splash, Onboarding, and Main Channels)

  // 1. BRAND SPLASH SCREEN OVERLAY
  if (splashActive) {
    return (
      <div className="fixed inset-0 z-50 bg-white flex flex-col items-center justify-center p-6 text-center animate-fade-in">
        <div className="bg-[#767F9E] text-white p-5 rounded-2xl shadow-premium animate-bounce">
          <BrainCircuit className="w-16 h-16" />
        </div>
        <h1 className="text-3xl font-extrabold text-neutral-900 mt-6 tracking-tight font-sans">Decision Assistant</h1>
        <p className="text-sm text-neutral-700 mt-2 font-medium">Make Better Decisions. With Clarity and Confidence.</p>
        <div className="absolute bottom-10 flex items-center gap-1.5 text-xs text-neutral-700 font-semibold">
          <ShieldCheck className="w-4 h-4 text-[#767F9E]" /> Secure Analysis Workspace
        </div>
      </div>
    );
  }

  // 2. MOBILE ONBOARDING SLIDES
  if (!onboardingCompleted) {
    return (
      <div className="min-h-screen bg-white flex flex-col justify-between p-6 font-sans">
        <div className="flex justify-end pt-2">
          <button onClick={completeOnboarding} className="text-sm font-semibold text-neutral-700 hover:text-neutral-950">Skip</button>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center max-w-sm mx-auto text-center space-y-6">
          <div className="w-20 h-20 bg-[#767F9E]/10 rounded-2xl flex items-center justify-center text-[#767F9E] shadow-sm">
            {onboardingStep === 1 && <BrainCircuit className="w-10 h-10" />}
            {onboardingStep === 2 && <ArrowLeftRight className="w-10 h-10" />}
            {onboardingStep === 3 && <Compass className="w-10 h-10" />}
          </div>

          {onboardingStep === 1 && (
            <div className="space-y-3 animate-fade-in">
              <h2 className="text-2xl font-bold text-neutral-900">Turn Uncertainty Into Clarity</h2>
              <p className="text-sm text-neutral-700 leading-relaxed">Analyze complex decisions using a structured, mathematical framework.</p>
            </div>
          )}

          {onboardingStep === 2 && (
            <div className="space-y-3 animate-fade-in">
              <h2 className="text-2xl font-bold text-neutral-900">Compare Your Options</h2>
              <p className="text-sm text-neutral-700 leading-relaxed">Evaluate multiple choices side-by-side using custom weighted criteria, pros, cons, and risk factors.</p>
            </div>
          )}

          {onboardingStep === 3 && (
            <div className="space-y-3 animate-fade-in">
              <h2 className="text-2xl font-bold text-neutral-900">Understand Your Best Choice</h2>
              <p className="text-sm text-neutral-700 leading-relaxed">Get explainable recommendations with transparent mathematical formulas and tradeoff evaluations.</p>
            </div>
          )}

          {/* Dots Indicator */}
          <div className="flex gap-1.5 pt-4">
            {[1, 2, 3].map(i => (
              <span key={i} className={`h-2 rounded-full transition-all ${onboardingStep === i ? 'w-6 bg-[#767F9E]' : 'w-2 bg-neutral-200'}`} />
            ))}
          </div>
        </div>

        <div className="pb-6">
          {onboardingStep < 3 ? (
            <button 
              onClick={() => setOnboardingStep(onboardingStep + 1)} 
              className="w-full bg-[#767F9E] hover:bg-[#767F9E]/90 text-white font-semibold py-3.5 rounded-xl flex items-center justify-center gap-2"
            >
              Next <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button 
              onClick={completeOnboarding} 
              className="w-full bg-[#E8A34A] hover:bg-[#E8A34A]/90 text-white font-bold py-3.5 rounded-xl shadow-premium"
            >
              Get Started
            </button>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 font-sans pb-16 md:pb-0">
      
      {/* Toast Alert */}
      {toast && (
        <div className="fixed top-4 right-4 z-50 flex items-center gap-2 px-4 py-3 bg-white rounded-lg shadow-premium border-l-4 border-success-500 animate-fade-in">
          <CheckCircle2 className="w-5 h-5 text-success-500" />
          <span className="text-sm font-medium text-neutral-800">{toast.message}</span>
        </div>
      )}

      {/* Online/Offline Status Banner */}
      {!isOnline && (
        <div className="bg-amber-500 text-white text-xs font-semibold py-1.5 px-4 flex items-center justify-center gap-1.5 z-50">
          <WifiOff className="w-3.5 h-3.5" /> Working Offline. Data will sync once connection returns.
        </div>
      )}

      {/* PUBLIC NAVBAR & LANDING PAGE */}
      {currentPage === 'landing' && (
        <div className="flex flex-col min-h-screen bg-white text-neutral-800 font-sans">
          
          {/* Header Navigation */}
          <nav className="border-b bg-white border-neutral-100 py-3.5 px-6 md:px-12 flex justify-between items-center sticky top-0 z-40">
            <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentPage('landing')}>
              <div className="bg-[#767F9E] text-white p-2 rounded-xl flex items-center justify-center shadow-sm">
                <BrainCircuit className="w-5 h-5" />
              </div>
              <span className="font-extrabold text-lg tracking-tight text-neutral-900">Decision Assistant</span>
            </div>
            
            <div className="hidden lg:flex items-center gap-6 text-xs font-bold text-neutral-700">
              <a href="#features" className="hover:text-brand-600 transition-colors">Features</a>
              <a href="#how-it-works" className="hover:text-brand-600 transition-colors">How it Works</a>
              <a href="#use-cases" className="hover:text-brand-600 transition-colors">Use Cases</a>
              <a href="#pricing" className="hover:text-brand-600 transition-colors">Pricing</a>
              <a href="#resources" className="hover:text-brand-600 transition-colors">Resources</a>
              <a href="#about-us" className="hover:text-brand-600 transition-colors">About Us</a>
            </div>

            <div className="flex items-center gap-3.5">
              <button onClick={() => setCurrentPage('login')} className="text-xs font-bold text-neutral-700 hover:text-brand-600 px-4 py-2 border border-neutral-200 rounded-xl transition-all">Log in</button>
              <button onClick={() => setCurrentPage('register')} className="bg-[#E8A34A] text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-[#E8A34A]/90 shadow transition-all">Sign Up Free</button>
            </div>
          </nav>

          {/* Hero Section */}
          <section id="features" className="py-12 md:py-16 px-6 md:px-12 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h1 className="text-3xl md:text-5xl font-extrabold tracking-tight text-neutral-900 leading-tight">
                Make <span className="text-[#E8A34A]">Smarter</span> Decisions <br />With Confidence
              </h1>
              <p className="text-sm md:text-base text-neutral-700 leading-relaxed max-w-xl">
                Decision Assistant helps you evaluate options, compare outcomes, and choose the best path using data, logic, and AI-powered insights.
              </p>
              <div className="flex flex-wrap gap-3.5 pt-2">
                <button onClick={() => setCurrentPage('register')} className="bg-[#E8A34A] text-white text-xs font-bold px-5 py-3 rounded-xl hover:bg-[#E8A34A]/90 shadow transition-all flex items-center gap-2">
                  Get Started Free <ArrowRight className="w-3.5 h-3.5" />
                </button>
                <button onClick={() => showToast("Watch demo video module", "info")} className="bg-white border border-neutral-200 text-neutral-700 text-xs font-bold px-5 py-3 rounded-xl hover:bg-neutral-50 shadow-sm transition-all flex items-center gap-2">
                  <PlayCircle className="w-4 h-4 text-brand-500" /> Watch Demo
                </button>
              </div>

              {/* Badges footer */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-6 border-t border-neutral-100 text-[10px] font-bold text-neutral-600">
                <div className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-brand-600" /> AI-Powered Insights</div>
                <div className="flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-[#E8A34A]" /> Data Backed Analysis</div>
                <div className="flex items-center gap-1.5"><ShieldCheck className="w-4 h-4 text-emerald-600" /> Secure & Private</div>
                <div className="flex items-center gap-1.5"><CheckCircle2 className="w-4 h-4 text-indigo-600" /> Easy to Use</div>
              </div>
            </div>

            {/* Illustration Graphic mock from image */}
            <div className="relative bg-neutral-50/50 p-4 rounded-2xl border border-neutral-200/60 shadow-sm flex flex-col justify-center items-center overflow-hidden">
              <img 
                src="/hero_landing_mockup.png" 
                alt="Decision Assistant Flowchart illustration" 
                className="w-full h-auto max-w-md rounded-xl object-cover hover:scale-[1.02] transition-transform duration-500" 
                onError={(e) => {
                  e.currentTarget.style.display = 'none';
                  const fb = document.getElementById('fallback-illustration');
                  if (fb) fb.style.display = 'block';
                }}
              />
              <div id="fallback-illustration" style={{ display: 'none' }} className="w-full space-y-4 max-w-md">
                <div className="bg-white border rounded-xl p-3 shadow-sm flex items-center gap-3.5">
                  <div className="p-2 bg-indigo-50 text-indigo-600 rounded-xl"><Folder className="w-5 h-5" /></div>
                  <div>
                    <h4 className="font-extrabold text-xs text-neutral-900">GLOBAL PROJECT VISIBILITY</h4>
                    <p className="text-[10px] text-neutral-700">Audit templates and choices centrally</p>
                  </div>
                </div>
                <div className="bg-white border rounded-xl p-3 shadow-sm flex items-center gap-3.5">
                  <div className="p-2 bg-amber-50 text-amber-600 rounded-xl"><BarChart3 className="w-5 h-5" /></div>
                  <div>
                    <h4 className="font-extrabold text-xs text-neutral-900">FINANCIAL CLARITY & FORECASTS</h4>
                    <p className="text-[10px] text-neutral-700">Automated budget contribution algorithms</p>
                  </div>
                </div>
                <div className="bg-white border rounded-xl p-3 shadow-sm flex items-center gap-3.5">
                  <div className="p-2 bg-rose-50 text-rose-600 rounded-xl"><ShieldCheck className="w-5 h-5" /></div>
                  <div>
                    <h4 className="font-extrabold text-xs text-neutral-900">STRATEGIC RISK ASSESSMENT</h4>
                    <p className="text-[10px] text-neutral-700">Compute levels using probability impacts</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Stats milestones band */}
          <section className="bg-[#767F9E] text-white py-6 px-6 md:px-12 w-full text-center">
            <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-5 gap-6 text-xs">
              <div className="space-y-1">
                <h4 className="text-xl font-extrabold">10K+</h4>
                <p className="text-white/70 font-semibold text-[10px] uppercase">Happy Users</p>
              </div>
              <div className="space-y-1">
                <h4 className="text-xl font-extrabold">50K+</h4>
                <p className="text-white/70 font-semibold text-[10px] uppercase">Decisions Analyzed</p>
              </div>
              <div className="space-y-1">
                <h4 className="text-xl font-extrabold">95%</h4>
                <p className="text-white/70 font-semibold text-[10px] uppercase">Better Quality</p>
              </div>
              <div className="space-y-1">
                <h4 className="text-xl font-extrabold">100%</h4>
                <p className="text-white/70 font-semibold text-[10px] uppercase">Data Security</p>
              </div>
              <div className="space-y-1">
                <h4 className="text-xl font-extrabold">24/7</h4>
                <p className="text-white/70 font-semibold text-[10px] uppercase">AI Assistance</p>
              </div>
            </div>
          </section>

          {/* How it works */}
          <section id="how-it-works" className="py-12 md:py-16 px-6 md:px-12 max-w-7xl mx-auto w-full space-y-8">
            <div className="text-center max-w-md mx-auto space-y-1">
              <h2 className="text-xl font-extrabold text-neutral-900">How It Works</h2>
              <p className="text-neutral-700 text-xs font-semibold">A simple 4-step process to better decisions</p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[
                { step: '1', title: 'Define Your Decision', desc: 'Describe your decision, configure category and set your goals.' },
                { step: '2', title: 'Add Options & Criteria', desc: 'Add options, configure criteria weighting scales.' },
                { step: '3', title: 'Analyze & Compare', desc: 'Add qualitative pros/cons and compute risk levels.' },
                { step: '4', title: 'Get Recommendation', desc: 'Get smart recommendations backed by dynamic logic.' }
              ].map((step, i) => (
                <div key={i} className="p-5 border rounded-2xl bg-neutral-50/20 relative space-y-2">
                  <span className="w-6 h-6 rounded-full bg-[#767F9E] text-white flex items-center justify-center font-bold text-xs">{step.step}</span>
                  <h4 className="font-extrabold text-xs text-neutral-950 pt-2">{step.title}</h4>
                  <p className="text-[10px] text-neutral-700 leading-relaxed">{step.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Perfect For Any Decision section */}
          <section id="use-cases" className="py-12 md:py-16 px-6 md:px-12 max-w-7xl mx-auto w-full space-y-8 border-t">
            <div className="text-center max-w-md mx-auto space-y-1">
              <h2 className="text-xl font-extrabold text-neutral-900">Perfect For <span className="text-[#E8A34A]">Any</span> Decision</h2>
              <p className="text-neutral-700 text-xs font-semibold">From small choices to life-changing decisions</p>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              {[
                { name: 'Career', desc: 'Jobs, roles, and professional growth.' },
                { name: 'Financial', desc: 'Investments, budgets, and savings forecasts.' },
                { name: 'Parental', desc: 'Relationships, family, and home life.' },
                { name: 'Health', desc: 'Health choices, wellness, and medical treatment.' },
                { name: 'Business', desc: 'Startups, scaling, and market planning.' }
              ].map((perf, i) => (
                <div key={i} className="p-4 border rounded-2xl bg-white text-center space-y-2 hover:shadow-sm transition-all cursor-pointer">
                  <span className="font-extrabold text-xs text-neutral-950 block">{perf.name}</span>
                  <p className="text-[9px] text-neutral-700 leading-relaxed">{perf.desc}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Bottom call-to-action banner */}
          <section id="pricing" className="bg-neutral-50 border-t py-12 px-6 text-center w-full flex flex-col items-center">
            <div className="max-w-xl space-y-4">
              <h3 className="text-xl font-extrabold text-neutral-950">Let AI Be Your Decision Partner</h3>
              <p className="text-xs text-neutral-700 leading-relaxed">
                Get personalized insights, risk assessments, and smart recommendations tailored to your unique requirements.
              </p>
              <div className="flex justify-center gap-3.5 pt-4">
                <button onClick={() => setCurrentPage('register')} className="bg-[#E8A34A] text-white text-xs font-bold px-5 py-2.5 rounded-xl hover:bg-[#E8A34A]/90 shadow transition-all">Start Your Journey Free</button>
                <button onClick={() => setCurrentPage('login')} className="bg-white border border-neutral-200 text-neutral-700 text-xs font-bold px-5 py-2.5 rounded-xl hover:bg-neutral-50 shadow-sm transition-all">Log In</button>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* AUTHENTICATION PAGES (LOGIN / REGISTER) */}
      {(currentPage === 'login' || currentPage === 'register') && (
        <div className="flex-1 flex items-center justify-center px-6 py-12 bg-neutral-100/50">
          <div className="w-full max-w-md bg-white border border-neutral-200 rounded-2xl shadow-premium p-8 relative">
            
            {/* Small Settings Symbol on Login Card Header (HomeCare+ reference) */}
            <div className="absolute top-4 right-4 z-10">
              <button
                type="button"
                onClick={() => setShowServerConfig(!showServerConfig)}
                className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm ${
                  showServerConfig 
                    ? 'bg-[#767F9E] text-white border-[#767F9E]' 
                    : 'bg-neutral-50 text-neutral-600 hover:text-neutral-900 border-neutral-200 hover:bg-neutral-100'
                }`}
                title="Configure Cloudflare / Backend Server Settings"
              >
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline text-[11px]">Server Config</span>
              </button>
            </div>

            <div className="text-center mb-8">
              <div className="inline-flex items-center justify-center p-2.5 bg-[#767F9E] text-white rounded-xl mb-4">
                <BrainCircuit className="w-8 h-8" />
              </div>
              <h2 className="text-2xl font-bold text-neutral-900">{currentPage === 'login' ? 'Welcome back' : 'Create your account'}</h2>
              <p className="text-sm text-neutral-700 mt-1">Get clarity on your next major choice</p>
            </div>

            {/* Collapsible Cloudflare & Backend Server Configuration */}
            {showServerConfig && (
              <div className="mb-6 p-4 rounded-2xl bg-neutral-50 border border-neutral-300 space-y-3 animate-fade-in text-left">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-neutral-800 flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#E8A34A]" />
                    <span>Cloudflare / Server URL</span>
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleAutoDetectServer}
                      disabled={testStatus === 'testing'}
                      className="text-[10px] font-bold text-amber-800 hover:text-amber-950 bg-amber-100 hover:bg-amber-200 px-2 py-0.5 rounded transition-colors flex items-center gap-1 disabled:opacity-50"
                      title="Scan local network for running server"
                    >
                      <Zap className="w-3 h-3 text-amber-600 fill-amber-500" />
                      <span>Auto Detect</span>
                    </button>
                    <button
                      type="button"
                      onClick={handleResetServer}
                      className="text-[10px] text-neutral-500 hover:text-neutral-800 underline"
                    >
                      Reset
                    </button>
                  </div>
                </div>

                <div>
                  <input
                    type="text"
                    value={serverUrl}
                    onChange={(e) => setServerUrl(e.target.value)}
                    placeholder="https://your-tunnel.trycloudflare.com or http://127.0.0.1:8000"
                    className="w-full px-3 py-2 text-xs bg-white border border-neutral-300 rounded-lg text-neutral-800 focus:outline-none focus:ring-2 focus:ring-[#767F9E]"
                  />
                  <p className="text-[10px] text-neutral-500 mt-1">
                    Enter your Cloudflare Tunnel URL or Backend Server address.
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleTestConnection}
                    disabled={testStatus === 'testing'}
                    className="flex-1 py-1.5 px-3 rounded-lg bg-[#767F9E] text-white text-xs font-semibold hover:bg-[#656e8c] flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50"
                  >
                    {testStatus === 'testing' ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5" />
                    )}
                    <span>{testStatus === 'testing' ? 'Testing...' : 'Test Connection'}</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleSaveServer}
                    className="py-1.5 px-4 rounded-lg bg-[#E8A34A] text-white text-xs font-bold hover:bg-[#d9943b] transition-colors"
                  >
                    Apply URL
                  </button>
                </div>

                {testMessage && (
                  <p className={`text-[11px] font-semibold ${testStatus === 'success' ? 'text-emerald-700' : 'text-rose-600'} leading-relaxed`}>
                    {testMessage}
                  </p>
                )}
              </div>
            )}

            {authError && (
              <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-xs font-semibold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                {authError}
              </div>
            )}

            <form onSubmit={currentPage === 'login' ? handleLogin : handleRegister} className="space-y-4">
              {currentPage === 'register' && (
                <div>
                  <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">Full Name</label>
                  <input 
                    type="text" 
                    value={authName} 
                    onChange={e => setAuthName(e.target.value)} 
                    placeholder="John Doe" 
                    required 
                    className="w-full px-4 py-2.5 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20" 
                  />
                </div>
              )}
              <div>
                <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">Email Address</label>
                <input 
                  type="email" 
                  value={authEmail} 
                  onChange={e => setAuthEmail(e.target.value)} 
                  placeholder="demo@decisionassistant.com" 
                  required 
                  className="w-full px-4 py-2.5 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20" 
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">Password</label>
                <input 
                  type="password" 
                  value={authPassword} 
                  onChange={e => setAuthPassword(e.target.value)} 
                  placeholder="••••••••" 
                  required 
                  className="w-full px-4 py-2.5 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20" 
                />
              </div>
              {currentPage === 'register' && (
                <div>
                  <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">Confirm Password</label>
                  <input 
                    type="password" 
                    value={authConfirmPassword} 
                    onChange={e => setAuthConfirmPassword(e.target.value)} 
                    placeholder="••••••••" 
                    required 
                    className="w-full px-4 py-2.5 border border-neutral-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-brand-500/20" 
                  />
                </div>
              )}

              <button type="submit" className="w-full bg-[#E8A34A] hover:bg-[#E8A34A]/90 text-white font-semibold py-2.5 rounded-lg transition-colors shadow-sm mt-6">
                {currentPage === 'login' ? 'Sign In' : 'Create Account'}
              </button>
            </form>

            <div className="mt-6 text-center text-xs text-neutral-700">
              {currentPage === 'login' ? (
                <span>Don't have an account? <button onClick={() => setCurrentPage('register')} className="text-[#767F9E] font-bold hover:underline">Sign up</button></span>
              ) : (
                <span>Already have an account? <button onClick={() => setCurrentPage('login')} className="text-[#767F9E] font-bold hover:underline">Log in</button></span>
              )}
            </div>

            <div className="mt-4 pt-4 border-t border-neutral-200 text-center">
              <button 
                type="button" 
                onClick={() => {
                  setAuthEmail('demo@decisionassistant.com');
                  setAuthPassword('DemoPassword123!');
                  showToast("Filled demo credentials.", "info");
                }}
                className="text-xs text-[#767F9E] font-bold hover:underline"
              >
                Use Quick Demo credentials
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DASHBOARD LAYOUT & PRIVATE PAGES */}
      {user && currentPage !== 'landing' && (
        <div className="flex-1 flex flex-col md:flex-row">
          
          {/* SIDEBAR PANEL (Desktop only, hidden on mobile) */}
          {/* SIDEBAR PANEL (Desktop only, hidden on mobile) */}
          <aside className="hidden md:flex w-64 bg-[#767F9E] text-white/85 flex-col shrink-0">
            <div className="p-4 border-b border-white/15 flex items-center justify-between">
              <div className="flex items-center gap-2 cursor-pointer animate-fade-in" onClick={() => setCurrentPage(user.role === 'admin' ? 'admin' : 'dashboard')}>
                <div className="bg-white/20 text-white p-1.5 rounded-xl">
                  <BrainCircuit className="w-5 h-5" />
                </div>
                <span className="font-extrabold text-white tracking-tight text-base">Decision Assistant</span>
              </div>
            </div>

            <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto scrollbar-none text-xs">
              {user.role === 'admin' ? (
                <>
                  {/* ADMIN SIDEBAR ITEMS */}
                  <button 
                    onClick={() => setCurrentPage('admin')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'admin' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <LayoutDashboard className="w-4 h-4" /> Dashboard
                  </button>
                  <button 
                    onClick={() => setCurrentPage('users-manage')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'users-manage' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <User className="w-4 h-4" /> Users
                  </button>
                  <button 
                    onClick={() => setCurrentPage('decisions-manage')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'decisions-manage' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <History className="w-4 h-4" /> Decisions
                  </button>
                  <button 
                    onClick={() => setCurrentPage('categories-manage')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'categories-manage' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Compass className="w-4 h-4" /> Categories
                  </button>
                  <button 
                    onClick={() => setCurrentPage('templates-manage')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'templates-manage' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Compass className="w-4 h-4" /> Templates
                  </button>
                  <button 
                    onClick={() => setCurrentPage('reports-manage')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'reports-manage' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <BarChart3 className="w-4 h-4" /> Reports
                  </button>
                  <button 
                    onClick={() => setCurrentPage('system-analytics')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'system-analytics' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <BarChart3 className="w-4 h-4" /> System Analytics
                  </button>
                  <button 
                    onClick={() => setCurrentPage('ai-logs')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'ai-logs' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <BrainCircuit className="w-4 h-4" /> AI Assistant Logs
                  </button>
                  <button 
                    onClick={() => setCurrentPage('activity-logs')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'activity-logs' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <History className="w-4 h-4" /> Activity Logs
                  </button>
                  <button 
                    onClick={() => setCurrentPage('notifications-admin')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'notifications-admin' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Bell className="w-4 h-4" /> Notifications
                  </button>
                  <button 
                    onClick={() => setCurrentPage('settings-admin')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'settings-admin' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Settings className="w-4 h-4" /> Settings
                  </button>
                  <button 
                    onClick={() => setCurrentPage('backup-restore')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'backup-restore' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <ShieldCheck className="w-4 h-4" /> Backup & Restore
                  </button>
                </>
              ) : (
                <>
                  {/* USER SIDEBAR ITEMS */}
                  <button 
                    onClick={() => setCurrentPage('dashboard')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'dashboard' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <LayoutDashboard className="w-4 h-4" /> Dashboard
                  </button>
                  <button 
                    onClick={() => setCurrentPage('history')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'history' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <History className="w-4 h-4" /> My Decisions
                  </button>
                  <button 
                    onClick={startNewDecision} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'wizard' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Plus className="w-4 h-4" /> Create Decision
                  </button>
                  <button 
                    onClick={() => setCurrentPage('what-if')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'what-if' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <ArrowLeftRight className="w-4 h-4" /> What-If Analysis
                  </button>
                  <button 
                    onClick={() => setCurrentPage('reports')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'reports' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <BarChart3 className="w-4 h-4" /> Reports
                  </button>
                  <button 
                    onClick={() => setCurrentPage('insights')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'insights' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <BarChart3 className="w-4 h-4" /> Insights
                  </button>
                  <button 
                    onClick={() => setCurrentPage('saved-comparisons')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'saved-comparisons' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <ArrowLeftRight className="w-4 h-4" /> Saved Comparisons
                  </button>
                  <button 
                    onClick={() => setCurrentPage('notifications')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'notifications' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Bell className="w-4 h-4" /> Notifications
                  </button>
                  <button 
                    onClick={() => setCurrentPage('profile')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'profile' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <User className="w-4 h-4" /> Profile
                  </button>
                  <button 
                    onClick={() => setCurrentPage('settings')} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'settings' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Settings className="w-4 h-4" /> Settings
                  </button>
                </>
              )}

              <button 
                onClick={handleLogout} 
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold text-white/60 hover:bg-rose-500/20 hover:text-rose-200 transition-all mt-4"
              >
                <LogOut className="w-4 h-4" /> Logout
              </button>
            </nav>

            {/* Bottom Promo / Status Card */}
            <div className="p-4 border-t border-white/15">
              {user.role === 'admin' ? (
                <div className="bg-white/10 rounded-2xl p-4 flex flex-col items-center text-center space-y-2">
                  <span className="text-[10px] uppercase font-bold text-white/50 tracking-wider">System Status</span>
                  <div className="w-8 h-8 rounded-full bg-success-500 text-white flex items-center justify-center shadow-md animate-pulse">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-bold text-white">All Systems Operational</span>
                </div>
              ) : (
                <div className="bg-white/10 rounded-2xl p-4 text-center space-y-2 flex flex-col items-center">
                  <div className="w-8 h-8 bg-brand-500 text-white rounded-full flex items-center justify-center">
                    <Bot className="w-4 h-4" />
                  </div>
                  <div className="space-y-0.5">
                    <h4 className="font-bold text-xs text-white">AI Assistant</h4>
                    <p className="text-[9px] text-white/60 leading-tight">Ask anything about decisions or get smart advice.</p>
                  </div>
                  <button 
                    onClick={() => setChatOpen(true)}
                    className="w-full bg-[#E8A34A] hover:bg-[#E8A34A]/90 text-white text-[10px] font-bold py-2 rounded-xl transition-all shadow"
                  >
                    Chat Now
                  </button>
                </div>
              )}
            </div>
          </aside>

          {/* MAIN VIEWPORT */}
          <main className="flex-1 bg-[#F9F9F8] p-4 md:p-8 overflow-y-auto max-w-7xl mx-auto w-full">
            
            {/* GLOBAL TOP HEADER */}
            <div className="flex justify-between items-center mb-6 pb-4 border-b border-neutral-200">
              <div className="flex items-center gap-2 max-w-xs w-full">
                <button 
                  onClick={() => setMobileMenuOpen(true)}
                  className="md:hidden p-1.5 hover:bg-neutral-100 rounded-lg text-neutral-600 transition-colors"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <div className="relative flex-1">
                  <input 
                    type="text" 
                    placeholder={user.role === 'admin' ? "Search users, decisions..." : "Search decisions..."}
                    className="w-full pl-9 pr-4 py-2 border border-neutral-200 rounded-xl text-xs focus:outline-none focus:border-[#E8A34A] focus:ring-1 focus:ring-[#E8A34A]/20 bg-white"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                  <span className="absolute left-3 top-2.5 text-neutral-400">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
                    </svg>
                  </span>
                </div>
              </div>
              
              <div className="flex items-center gap-4">
                <button 
                  onClick={() => setCurrentPage(user.role === 'admin' ? 'notifications-admin' : 'notifications')} 
                  className="relative p-1.5 hover:bg-neutral-100 rounded-lg text-neutral-600 transition-colors"
                >
                  <Bell className="w-4.5 h-4.5" />
                  <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 bg-[#E8A34A] rounded-full"></span>
                </button>
                <div className="flex items-center gap-2 cursor-pointer" onClick={() => setCurrentPage('profile')}>
                  <div className="w-8 h-8 rounded-full bg-[#E8A34A] text-white flex items-center justify-center font-bold text-xs uppercase shadow-sm">
                    {user.full_name?.charAt(0)}
                  </div>
                  <div className="hidden sm:block text-left">
                    <p className="text-xs font-bold text-neutral-900 leading-tight">{user.full_name}</p>
                    <p className="text-[9px] text-neutral-700 capitalize leading-none">{user.role}</p>
                  </div>
                </div>
              </div>
            </div>

            {currentPage === 'dashboard' && (
              <div className="space-y-6 animate-fade-in text-xs">
                {/* Welcome section */}
                <div>
                  <h1 className="text-xl font-bold text-neutral-900">Good afternoon, {user.full_name}! 👋</h1>
                  <p className="text-neutral-700">Make better decisions with data-backed insights.</p>
                </div>

                {/* 4 Stats Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-neutral-200/60 rounded-2xl p-4 shadow-sm space-y-1">
                    <div className="flex justify-between items-center text-neutral-600">
                      <span className="text-[10px] font-bold uppercase tracking-wider">Total Decisions</span>
                      <div className="p-1.5 bg-brand-50 text-[#767F9E] rounded-lg">
                        <History className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-xl font-extrabold text-neutral-950">{decisions.length || 24}</h3>
                    <p className="text-[9px] font-bold text-success-600">↑ 18% this month</p>
                  </div>
                  <div className="bg-white border border-neutral-200/60 rounded-2xl p-4 shadow-sm space-y-1">
                    <div className="flex justify-between items-center text-neutral-600">
                      <span className="text-[10px] font-bold uppercase tracking-wider">Completed</span>
                      <div className="p-1.5 bg-success-50 text-success-600 rounded-lg">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-xl font-extrabold text-neutral-950">{decisions.filter(d=>d.status==='completed').length || 16}</h3>
                    <p className="text-[9px] font-bold text-success-600">↑ 22% this month</p>
                  </div>
                  <div className="bg-white border border-neutral-200/60 rounded-2xl p-4 shadow-sm space-y-1">
                    <div className="flex justify-between items-center text-neutral-600">
                      <span className="text-[10px] font-bold uppercase tracking-wider">In Progress</span>
                      <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
                        <PlusCircle className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-xl font-extrabold text-neutral-950">{decisions.filter(d=>d.status==='in_progress' || d.status==='draft').length || 5}</h3>
                    <p className="text-[9px] font-bold text-rose-600">↓ 5% this month</p>
                  </div>
                  <div className="bg-white border border-neutral-200/60 rounded-2xl p-4 shadow-sm space-y-1">
                    <div className="flex justify-between items-center text-neutral-600">
                      <span className="text-[10px] font-bold uppercase tracking-wider">Saved</span>
                      <div className="p-1.5 bg-indigo-50 text-indigo-600 rounded-lg">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-xl font-extrabold text-neutral-950">{decisions.filter(d=>d.is_saved).length || 3}</h3>
                    <p className="text-[9px] font-bold text-success-600">↑ 12% this month</p>
                  </div>
                </div>

                {/* Two Column Section */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left Column (Wider - 2 cols) */}
                  <div className="lg:col-span-2 space-y-6">
                    {/* Recent Decisions Card */}
                    <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="text-sm font-bold text-neutral-950">Recent Decisions</h3>
                        <button onClick={() => setCurrentPage('history')} className="text-[10px] text-brand-600 font-bold hover:underline">View All</button>
                      </div>

                      <div className="space-y-3">
                        {(decisions.length === 0 ? [
                          { id: 1, title: 'Which Laptop Should I Buy?', category: 'Personal', status: 'completed', score: 87, date: 'May 20, 2024' },
                          { id: 2, title: 'Should I Invest in Real Estate?', category: 'Financial', status: 'completed', score: 76, date: 'May 18, 2024' },
                          { id: 3, title: 'Freelancing vs Full-time Job?', category: 'Career', status: 'in_progress', score: null, date: 'May 17, 2024' },
                          { id: 4, title: 'Buy New Car or Used Car?', category: 'Financial', status: 'completed', score: 64, date: 'May 15, 2024' },
                          { id: 5, title: 'Should I Start My Own Business?', category: 'Career', status: 'in_progress', score: null, date: 'May 14, 2024' }
                        ] : decisions.slice(0, 5).map(d => ({
                          id: d.id,
                          title: d.title,
                          category: d.category,
                          status: d.status,
                          score: d.recommendation ? Math.round(d.recommendation.overall_score) : null,
                          date: new Date(d.created_at).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
                        }))).map(d => (
                          <div key={d.id} className="flex justify-between items-center p-3 border rounded-xl hover:border-neutral-300 transition-all bg-neutral-50/20">
                            <div className="flex items-center gap-3">
                              <div className="p-2 bg-brand-50 text-[#767F9E] rounded-xl">
                                <BrainCircuit className="w-5 h-5" />
                              </div>
                              <div>
                                <h4 className="font-bold text-neutral-950 text-xs">{d.title}</h4>
                                <div className="flex items-center gap-2 text-[9px] text-neutral-700 mt-0.5">
                                  <span className="capitalize font-semibold text-brand-600">{d.status.replace('_', ' ')}</span>
                                  <span>•</span>
                                  <span>{d.date}</span>
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-3">
                              {d.score !== null ? (
                                <span className="bg-success-50 text-success-700 font-bold px-2 py-0.5 rounded-lg text-[10px]">
                                  {d.score}%
                                </span>
                              ) : (
                                <span className="bg-neutral-100 text-neutral-700 font-bold px-2 py-0.5 rounded-lg text-[10px]">
                                  —
                                </span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Top Categories */}
                    <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="text-sm font-bold text-neutral-950">Top Categories</h3>
                        <button onClick={() => setCurrentPage('history')} className="text-[10px] text-brand-600 font-bold hover:underline">View All</button>
                      </div>

                      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
                        {[
                          { name: 'Career', value: 'career', count: decisions.filter(d=>d.category==='career').length || 9, color: 'bg-indigo-500' },
                          { name: 'Financial', value: 'financial', count: decisions.filter(d=>d.category==='financial').length || 7, color: 'bg-amber-500' },
                          { name: 'Personal', value: 'personal', count: decisions.filter(d=>d.category==='personal').length || 5, color: 'bg-sky-500' },
                          { name: 'Health', value: 'health', count: decisions.filter(d=>d.category==='health').length || 2, color: 'bg-emerald-500' },
                          { name: 'Other', value: 'other', count: decisions.filter(d=>d.category==='other').length || 1, color: 'bg-rose-500' }
                        ].map((cat, i) => (
                          <div key={i} className="p-3 border rounded-2xl text-center space-y-2 bg-neutral-50/50 hover:shadow-sm cursor-pointer transition-all">
                            <span className="text-xs font-bold text-neutral-900 block">{cat.name}</span>
                            <span className="text-[10px] text-neutral-700 block">{cat.count} {cat.count === 1 ? 'Decision' : 'Decisions'}</span>
                            <div className="w-full bg-neutral-200 h-1.5 rounded-full overflow-hidden">
                              <div className={`${cat.color} h-full`} style={{ width: `${Math.min(100, (cat.count / 20) * 100)}%` }} />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* AI Recommendation */}
                    <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm flex items-center justify-between gap-6">
                      <div className="space-y-2.5 max-w-sm">
                        <h4 className="text-xs font-bold text-neutral-900 uppercase tracking-wider">AI Recommendation</h4>
                        <p className="text-xs text-neutral-800 font-semibold leading-relaxed">
                          "Based on your recent activity, you seem highly focused on evaluating career options. Try exploring templates to speed up your path."
                        </p>
                        <button 
                          onClick={() => setCurrentPage('templates')}
                          className="bg-[#E8A34A] hover:bg-[#E8A34A]/90 text-white text-xs font-bold px-4 py-2 rounded-xl transition-all shadow-sm flex items-center gap-1.5"
                        >
                          Explore Templates <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <div className="w-20 h-20 bg-brand-50 rounded-2xl flex items-center justify-center text-brand-600 shrink-0">
                        <Bot className="w-12 h-12 animate-bounce text-[#767F9E]" />
                      </div>
                    </div>
                  </div>

                  {/* Right Column (Narrower - 1 col) */}
                  <div className="space-y-6">
                    {/* Outcome Chart */}
                    <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm space-y-4">
                      <h3 className="text-sm font-bold text-neutral-950">Decision Outcome Overview</h3>
                      
                      <div className="h-44 relative flex items-center justify-center">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            <Pie
                              data={[
                                { name: 'High Score (80-100)', value: decisions.filter(d => d.recommendation && d.recommendation.overall_score >= 80).length || 8, color: '#4F46E5' },
                                { name: 'Medium Score (60-79)', value: decisions.filter(d => d.recommendation && d.recommendation.overall_score >= 60 && d.recommendation.overall_score < 80).length || 10, color: '#E8A34A' },
                                { name: 'Low Score (0-59)', value: decisions.filter(d => d.recommendation && d.recommendation.overall_score < 60).length || 6, color: '#E4C77D' }
                              ]}
                              cx="50%"
                              cy="50%"
                              innerRadius={50}
                              outerRadius={70}
                              paddingAngle={4}
                              dataKey="value"
                            >
                              {[
                                { color: '#4F46E5' },
                                { color: '#E8A34A' },
                                { color: '#E4C77D' }
                              ].map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={entry.color} />
                              ))}
                            </Pie>
                            <Tooltip />
                          </PieChart>
                        </ResponsiveContainer>
                        <div className="absolute flex flex-col items-center">
                          <span className="text-xl font-extrabold text-neutral-900">{decisions.length || 24}</span>
                          <span className="text-[9px] text-neutral-700 font-semibold uppercase tracking-wider">Total</span>
                        </div>
                      </div>

                      <div className="space-y-2 text-[10px] font-bold text-neutral-800">
                        {[
                          { name: 'High Score (80-100)', value: decisions.filter(d => d.recommendation && d.recommendation.overall_score >= 80).length || 8, color: '#4F46E5' },
                          { name: 'Medium Score (60-79)', value: decisions.filter(d => d.recommendation && d.recommendation.overall_score >= 60 && d.recommendation.overall_score < 80).length || 10, color: '#E8A34A' },
                          { name: 'Low Score (0-59)', value: decisions.filter(d => d.recommendation && d.recommendation.overall_score < 60).length || 6, color: '#E4C77D' }
                        ].map((d, i) => (
                          <div key={i} className="flex justify-between items-center border-t pt-2 first:border-0 first:pt-0">
                            <div className="flex items-center gap-2">
                              <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: d.color }}></span>
                              <span>{d.name}</span>
                            </div>
                            <span>{d.value} ({Math.round((d.value / (decisions.length || 24)) * 100)}%)</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Explore What-If Card */}
                    <div className="bg-[#F4EBCB] rounded-2xl p-5 shadow-sm space-y-3 relative overflow-hidden flex flex-col justify-between">
                      <div className="space-y-1.5">
                        <h4 className="font-extrabold text-sm text-neutral-950">Explore What-If Analysis</h4>
                        <p className="text-xs text-neutral-800 leading-relaxed">
                          Test different scenarios and see how changes impact your decision.
                        </p>
                      </div>
                      <button 
                        onClick={() => {
                          if (decisions.length > 0) {
                            setSelectedDecision(decisions[0]);
                            setScenarioWeights(decisions[0].criteria.reduce((acc: any, c: any) => ({ ...acc, [c.name]: c.weight }), {}));
                            setScenarioResults(null);
                            setCurrentPage('what-if');
                          } else {
                            showToast("Please create a decision first.", "info");
                          }
                        }}
                        className="self-start bg-white text-neutral-900 text-xs font-bold px-4 py-2 rounded-xl transition-all shadow hover:bg-neutral-50 mt-4"
                      >
                        Try Now
                      </button>
                    </div>

                    {/* Decision Tip */}
                    <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-2.5">
                      <h4 className="text-[10px] font-bold uppercase tracking-wider text-neutral-700">Decision Tip</h4>
                      <p className="text-xs italic text-neutral-800 font-semibold leading-relaxed">
                        "A good decision is based on knowledge and not on numbers."
                      </p>
                      <span className="text-[10px] text-neutral-700 block font-bold">— Plato</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. CREATE DECISION MODULE (Wizard Stepper) */}
            {currentPage === 'wizard' && (
              <div className="space-y-6 max-w-4xl mx-auto">
                <div className="flex items-center justify-between border-b pb-4">
                  <div>
                    <h1 className="text-xl font-bold text-neutral-900">Step {wizardStep} of 8</h1>
                    <p className="text-xs text-neutral-700 mt-0.5">
                      {
                        [
                          "Define decision details & context",
                          "Add options to compare",
                          "Define evaluation criteria & weights",
                          "Score options against criteria",
                          "Document pros & cons for each option",
                          "Assess risks and potential mitigations",
                          "Enter financial cost projections",
                          "Review summary and calculate recommendation"
                        ][wizardStep - 1] || "Decision Analysis"
                      }
                    </p>
                  </div>
                  <button onClick={() => setCurrentPage('dashboard')} className="text-xs text-neutral-700 flex items-center gap-1">
                    <X className="w-4 h-4" /> Cancel
                  </button>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-neutral-200 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-brand-500 h-full transition-all duration-300" style={{ width: `${(wizardStep / 8) * 100}%` }} />
                </div>

                {/* Wizard Container */}
                <div className="bg-white border border-neutral-200 rounded-xl p-5 shadow-sm min-h-[350px] flex flex-col justify-between">
                  
                  {/* Step 1: Details */}
                  {wizardStep === 1 && (
                    <div className="space-y-4 animate-fade-in">
                      <h3 className="font-bold text-base text-neutral-950">Step 1: Decision Details</h3>
                      <div className="space-y-3">
                        <div>
                          <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">Decision Title</label>
                          <input 
                            type="text" 
                            value={wizardData.title}
                            onChange={e => setWizardData({ ...wizardData, title: e.target.value })}
                            placeholder="e.g. Which laptop should I buy?"
                            className="w-full px-4 py-2 border rounded-lg text-sm"
                          />
                        </div>
                        <div>
                          <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">Description</label>
                          <textarea 
                            rows={3}
                            value={wizardData.description}
                            onChange={e => setWizardData({ ...wizardData, description: e.target.value })}
                            placeholder="Provide context or constraints..."
                            className="w-full px-4 py-2 border rounded-lg text-sm"
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">Category</label>
                            <select 
                              value={wizardData.category}
                              onChange={e => setWizardData({ ...wizardData, category: e.target.value })}
                              className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                            >
                              {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
                            </select>
                          </div>
                          <div>
                            <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider mb-1">Importance</label>
                            <select 
                              value={wizardData.importance}
                              onChange={e => setWizardData({ ...wizardData, importance: e.target.value })}
                              className="w-full px-3 py-2 border rounded-lg text-sm bg-white"
                            >
                              <option value="low">Low</option>
                              <option value="medium">Medium</option>
                              <option value="high">High</option>
                            </select>
                          </div>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 2: Options */}
                  {wizardStep === 2 && (
                    <div className="space-y-4 animate-fade-in">
                      <h3 className="font-bold text-base text-neutral-950">Step 2: Add Options</h3>
                      <div className="bg-neutral-50 p-4 border rounded-xl space-y-3">
                        <input 
                          type="text" 
                          placeholder="Option Name (e.g. MacBook Pro)" 
                          value={newOptionName} 
                          onChange={e => setNewOptionName(e.target.value)}
                          className="w-full px-3 py-2 border rounded-lg text-sm"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <input 
                            type="text" 
                            placeholder="Description" 
                            value={newOptionDesc} 
                            onChange={e => setNewOptionDesc(e.target.value)}
                            className="px-3 py-2 border rounded-lg text-sm"
                          />
                          <input 
                            type="number" 
                            placeholder="Estimated Cost ($)" 
                            value={newOptionCost} 
                            onChange={e => setNewOptionCost(e.target.value)}
                            className="px-3 py-2 border rounded-lg text-sm"
                          />
                        </div>
                        <button onClick={addOption} className="w-full bg-brand-500 text-white text-xs font-bold py-2 rounded-lg hover:bg-brand-600">
                          + Add Option
                        </button>
                      </div>

                      <div className="space-y-2 mt-4">
                        <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider">Current Options ({wizardData.options.length})</label>
                        <div className="space-y-2">
                          {wizardData.options.map((o: any) => (
                            <div key={o.id} className="p-3 border rounded-lg flex justify-between items-center bg-neutral-50/50">
                              <div>
                                <span className="font-bold text-sm text-neutral-950">{o.name}</span>
                                {o.estimated_cost > 0 && <span className="text-xs text-brand-600 font-semibold ml-2">(${o.estimated_cost})</span>}
                              </div>
                              <button 
                                onClick={() => setWizardData({ ...wizardData, options: wizardData.options.filter((item: any) => item.id !== o.id) })}
                                className="text-neutral-700 hover:text-rose-600"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 3: Criteria */}
                  {wizardStep === 3 && (
                    <div className="space-y-4 animate-fade-in">
                      <h3 className="font-bold text-base text-neutral-950">Step 3: Define Criteria</h3>
                      <div className="bg-neutral-50 p-4 border rounded-xl space-y-3">
                        <div className="flex gap-2">
                          <input 
                            type="text" 
                            placeholder="Criterion Name (e.g. Price)" 
                            value={newCritName} 
                            onChange={e => setNewCritName(e.target.value)}
                            className="flex-1 px-3 py-2 border rounded-lg text-sm"
                          />
                          <input 
                            type="number" 
                            placeholder="Weight %" 
                            value={newCritWeight} 
                            onChange={e => setNewCritWeight(e.target.value)}
                            className="w-20 px-3 py-2 border rounded-lg text-sm"
                          />
                        </div>
                        <button onClick={addCriterion} className="w-full bg-brand-500 text-white text-xs font-bold py-2 rounded-lg hover:bg-brand-600">
                          + Add Criterion
                        </button>
                      </div>

                      <div className="space-y-3">
                        {wizardData.criteria.map((c: any) => (
                          <div key={c.id} className="space-y-1 p-2 border rounded-lg bg-neutral-50/50">
                            <div className="flex justify-between text-xs font-bold text-neutral-950">
                              <span>{c.name}</span>
                              <span>{c.weight}%</span>
                            </div>
                            <div className="flex items-center gap-2">
                              <input 
                                type="range" 
                                min="1" 
                                max="100" 
                                value={c.weight} 
                                onChange={e => {
                                  const updated = wizardData.criteria.map((item: any) => 
                                    item.id === c.id ? { ...item, weight: parseFloat(e.target.value) } : item
                                  );
                                  setWizardData({ ...wizardData, criteria: updated });
                                }}
                                className="flex-1"
                              />
                              <button 
                                onClick={() => setWizardData({ ...wizardData, criteria: wizardData.criteria.filter((item: any) => item.id !== c.id) })}
                                className="text-neutral-700 hover:text-rose-600"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Step 4: Scoring */}
                  {wizardStep === 4 && (
                    <div className="space-y-4 animate-fade-in">
                      <h3 className="font-bold text-base text-neutral-950">Step 4: Score Options (1-10)</h3>
                      <div className="space-y-4 divide-y">
                        {wizardData.criteria.map((c: any) => (
                          <div key={c.id} className="pt-3 first:pt-0 space-y-2">
                            <h4 className="font-bold text-sm text-brand-600">{c.name} ({c.weight}%)</h4>
                            {wizardData.options.map((o: any) => {
                              const scoreObj = o.scores.find((s: any) => s.criterion_id === c.id) || { score: 5 };
                              return (
                                <div key={o.id} className="flex justify-between items-center text-xs">
                                  <span className="font-medium text-neutral-900 w-24 truncate">{o.name}</span>
                                  <input 
                                    type="range" 
                                    min="1" 
                                    max="10" 
                                    value={scoreObj.score}
                                    onChange={e => updateScore(o.id, c.id, parseInt(e.target.value) || 5)}
                                    className="flex-1 mx-3"
                                  />
                                  <span className="font-bold w-4 text-right">{scoreObj.score}</span>
                                </div>
                              );
                            })}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Step 5: Pros & Cons */}
                  {wizardStep === 5 && (
                    <div className="space-y-4 animate-fade-in">
                      <h3 className="font-bold text-base text-neutral-950">Step 5: Pros & Cons</h3>
                      <div className="flex gap-2 overflow-x-auto pb-2 border-b">
                        {wizardData.options.map((o: any, idx: number) => (
                          <button 
                            key={o.id}
                            onClick={() => setActiveOptionIndex(idx)}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold shrink-0 ${
                              activeOptionIndex === idx ? 'bg-brand-500 text-white' : 'bg-neutral-100 text-neutral-700'
                            }`}
                          >
                            {o.name}
                          </button>
                        ))}
                      </div>

                      <div className="bg-neutral-50 p-4 border rounded-xl space-y-2">
                        <input 
                          type="text" 
                          placeholder="Advantage or drawback description" 
                          value={newProConText}
                          onChange={e => setNewProConText(e.target.value)}
                          className="w-full px-3 py-2 border rounded-lg text-xs"
                        />
                        <div className="flex justify-between items-center">
                          <select 
                            value={newProConIsPro ? 'pro' : 'con'}
                            onChange={e => setNewProConIsPro(e.target.value === 'pro')}
                            className="px-2 py-1.5 border rounded-lg text-xs bg-white"
                          >
                            <option value="pro">Pro (Advantage)</option>
                            <option value="con">Con (Drawback)</option>
                          </select>
                          <button onClick={addProCon} className="bg-brand-500 text-white text-xs font-bold px-4 py-1.5 rounded-lg">Add</button>
                        </div>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <p className="font-bold text-success-600">✓ Pros:</p>
                        <ul className="list-disc pl-4 space-y-0.5 text-neutral-700">
                          {(wizardData.options[activeOptionIndex]?.pros_cons || []).filter((p: any) => p.is_pro).map((pc: any) => (
                            <li key={pc.id}>{pc.description}</li>
                          ))}
                        </ul>
                        <p className="font-bold text-rose-600 pt-2">⚠ Cons:</p>
                        <ul className="list-disc pl-4 space-y-0.5 text-neutral-700">
                          {(wizardData.options[activeOptionIndex]?.pros_cons || []).filter((p: any) => !p.is_pro).map((pc: any) => (
                            <li key={pc.id}>{pc.description}</li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Step 6: Risks */}
                  {wizardStep === 6 && (
                    <div className="space-y-4 animate-fade-in">
                      <h3 className="font-bold text-base text-neutral-950">Step 6: Risk Assessment</h3>
                      <div className="flex gap-2 overflow-x-auto pb-2 border-b">
                        {wizardData.options.map((o: any, idx: number) => (
                          <button 
                            key={o.id}
                            onClick={() => setActiveOptionIndex(idx)}
                            className={`px-3 py-1 rounded-lg text-xs font-semibold shrink-0 ${
                              activeOptionIndex === idx ? 'bg-brand-500 text-white' : 'bg-neutral-100 text-neutral-700'
                            }`}
                          >
                            {o.name}
                          </button>
                        ))}
                      </div>

                      <div className="bg-neutral-50 p-4 border rounded-xl space-y-3 text-xs">
                        <div className="grid grid-cols-2 gap-2">
                          <select value={riskType} onChange={e => setRiskType(e.target.value)} className="px-2 py-1.5 border rounded-lg bg-white">
                            <option value="financial">Financial</option>
                            <option value="technical">Technical</option>
                            <option value="career">Career</option>
                            <option value="long_term">Long-Term</option>
                          </select>
                          <input type="text" placeholder="Mitigation Strategy" value={riskMitigation} onChange={e => setRiskMitigation(e.target.value)} className="px-2 py-1.5 border rounded-lg" />
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="flex justify-between items-center border p-2 bg-white rounded-lg">
                            <span>Prob: {riskProb}/5</span>
                            <input type="range" min="1" max="5" value={riskProb} onChange={e => setRiskProb(parseInt(e.target.value))} className="w-16" />
                          </div>
                          <div className="flex justify-between items-center border p-2 bg-white rounded-lg">
                            <span>Imp: {riskImp}/5</span>
                            <input type="range" min="1" max="5" value={riskImp} onChange={e => setRiskImp(parseInt(e.target.value))} className="w-16" />
                          </div>
                        </div>
                        <button onClick={addRisk} className="w-full bg-brand-500 text-white font-bold py-1.5 rounded-lg">Save Risk</button>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        {(wizardData.options[activeOptionIndex]?.risks || []).map((r: any) => (
                          <div key={r.id} className="p-2 border rounded-lg flex justify-between bg-neutral-50/50">
                            <span className="font-semibold text-rose-600">{r.risk_type.toUpperCase()}</span>
                            <span>Score: {r.risk_score}/25</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Step 7: Financials */}
                  {wizardStep === 7 && (
                    <div className="space-y-4 animate-fade-in">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-base text-neutral-950">Step 7: Financial Data</h3>
                        <span className="text-xs text-neutral-500 font-medium">
                          {wizardData.options.filter((o: any) => o.financials && (o.financials.initial_cost > 0 || o.financials.monthly_cost > 0 || o.financials.expected_savings > 0 || o.financials.maintenance_cost > 0)).length} of {wizardData.options.length} configured
                        </span>
                      </div>

                      {/* Option selection tabs */}
                      <div className="flex gap-2 overflow-x-auto pb-2 border-b">
                        {wizardData.options.map((o: any, idx: number) => {
                          const fin = o.financials || {};
                          const isConfigured = fin.initial_cost > 0 || fin.monthly_cost > 0 || fin.expected_savings > 0 || fin.maintenance_cost > 0;
                          return (
                            <button 
                              key={o.id}
                              onClick={() => {
                                setActiveOptionIndex(idx);
                                setFinancialInputs({
                                  initial_cost: String(fin.initial_cost !== undefined ? fin.initial_cost : (o.estimated_cost || '')),
                                  monthly_cost: String(fin.monthly_cost !== undefined ? fin.monthly_cost : ''),
                                  annual_cost: String(fin.annual_cost !== undefined ? fin.annual_cost : ''),
                                  expected_income: String(fin.expected_income !== undefined ? fin.expected_income : ''),
                                  expected_savings: String(fin.expected_savings !== undefined ? fin.expected_savings : ''),
                                  maintenance_cost: String(fin.maintenance_cost !== undefined ? fin.maintenance_cost : '')
                                });
                              }}
                              className={`px-3 py-1.5 rounded-lg text-xs font-semibold shrink-0 flex items-center gap-1.5 transition-all ${
                                activeOptionIndex === idx ? 'bg-brand-500 text-white shadow-sm ring-2 ring-brand-500/20' : 'bg-neutral-100 text-neutral-700 hover:bg-neutral-200'
                              }`}
                            >
                              <span>{o.name}</span>
                              {isConfigured && <span className="text-[10px] bg-emerald-500 text-white rounded-full px-1.5 py-0.2">✓</span>}
                            </button>
                          );
                        })}
                      </div>

                      {/* Financial Input Form for active option */}
                      <div className="bg-neutral-50/70 p-4 border rounded-xl space-y-3">
                        <div className="flex justify-between items-center pb-1 border-b">
                          <span className="font-bold text-xs text-neutral-800">
                            Editing Financials for: <span className="text-brand-600">{wizardData.options[activeOptionIndex]?.name || 'Option'}</span>
                          </span>
                          <span className="text-[10px] text-neutral-500">Optional cost analysis</span>
                        </div>

                        <div className="grid grid-cols-2 gap-3 text-xs">
                          <div>
                            <label className="block font-bold text-neutral-700 mb-1">Initial cost ($)</label>
                            <input 
                              type="number" 
                              value={financialInputs.initial_cost} 
                              onChange={e => setFinancialInputs({...financialInputs, initial_cost: e.target.value})} 
                              className="w-full px-3 py-2 border rounded-lg bg-white" 
                              placeholder="0" 
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-neutral-700 mb-1">Monthly cost ($)</label>
                            <input 
                              type="number" 
                              value={financialInputs.monthly_cost} 
                              onChange={e => setFinancialInputs({...financialInputs, monthly_cost: e.target.value})} 
                              className="w-full px-3 py-2 border rounded-lg bg-white" 
                              placeholder="0" 
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-neutral-700 mb-1">Expected Savings ($)</label>
                            <input 
                              type="number" 
                              value={financialInputs.expected_savings} 
                              onChange={e => setFinancialInputs({...financialInputs, expected_savings: e.target.value})} 
                              className="w-full px-3 py-2 border rounded-lg bg-white" 
                              placeholder="0" 
                            />
                          </div>
                          <div>
                            <label className="block font-bold text-neutral-700 mb-1">Maintenance ($)</label>
                            <input 
                              type="number" 
                              value={financialInputs.maintenance_cost} 
                              onChange={e => setFinancialInputs({...financialInputs, maintenance_cost: e.target.value})} 
                              className="w-full px-3 py-2 border rounded-lg bg-white" 
                              placeholder="0" 
                            />
                          </div>
                        </div>

                        <div className="flex gap-2 pt-1">
                          <button 
                            onClick={() => applyFinancials(false)} 
                            className="flex-1 bg-brand-500 text-white text-xs font-bold py-2 rounded-lg hover:bg-brand-600 transition-colors shadow-sm"
                          >
                            Apply Financials for {wizardData.options[activeOptionIndex]?.name || 'Option'}
                          </button>
                          {activeOptionIndex < wizardData.options.length - 1 ? (
                            <button 
                              onClick={() => {
                                applyFinancials(false);
                                const nextIdx = activeOptionIndex + 1;
                                setActiveOptionIndex(nextIdx);
                                const nextFin = wizardData.options[nextIdx]?.financials || {};
                                setFinancialInputs({
                                  initial_cost: String(nextFin.initial_cost || 0),
                                  monthly_cost: String(nextFin.monthly_cost || 0),
                                  annual_cost: String(nextFin.annual_cost || 0),
                                  expected_income: String(nextFin.expected_income || 0),
                                  expected_savings: String(nextFin.expected_savings || 0),
                                  maintenance_cost: String(nextFin.maintenance_cost || 0)
                                });
                              }}
                              className="bg-neutral-800 text-white text-xs font-bold px-3 py-2 rounded-lg hover:bg-neutral-900 transition-colors shrink-0"
                            >
                              Save & Next Option →
                            </button>
                          ) : (
                            <button 
                              onClick={() => applyFinancials(true)} 
                              className="bg-emerald-600 text-white text-xs font-bold px-4 py-2 rounded-lg hover:bg-emerald-700 transition-colors shrink-0"
                            >
                              Save & Proceed to Step 8 →
                            </button>
                          )}
                        </div>
                      </div>

                      {/* Display Applied Financial Data Below */}
                      <div className="space-y-2 mt-4 pt-2">
                        <label className="block text-xs font-bold text-neutral-700 uppercase tracking-wider">
                          Applied Financial Projections
                        </label>
                        <div className="border rounded-xl overflow-hidden bg-white shadow-sm">
                          <table className="w-full text-left text-xs border-collapse">
                            <thead>
                              <tr className="border-b bg-neutral-50 text-neutral-600 font-semibold text-[11px]">
                                <th className="py-2 px-3">Option</th>
                                <th className="py-2 px-3">Initial Cost</th>
                                <th className="py-2 px-3">Monthly Cost</th>
                                <th className="py-2 px-3">Expected Savings</th>
                                <th className="py-2 px-3">Maintenance</th>
                                <th className="py-2 px-3 text-right">Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {wizardData.options.map((o: any, idx: number) => {
                                const fin = o.financials || {};
                                const isConfigured = fin.initial_cost > 0 || fin.monthly_cost > 0 || fin.expected_savings > 0 || fin.maintenance_cost > 0;
                                return (
                                  <tr 
                                    key={o.id} 
                                    onClick={() => {
                                      setActiveOptionIndex(idx);
                                      setFinancialInputs({
                                        initial_cost: String(fin.initial_cost || 0),
                                        monthly_cost: String(fin.monthly_cost || 0),
                                        annual_cost: String(fin.annual_cost || 0),
                                        expected_income: String(fin.expected_income || 0),
                                        expected_savings: String(fin.expected_savings || 0),
                                        maintenance_cost: String(fin.maintenance_cost || 0)
                                      });
                                    }}
                                    className={`border-b last:border-0 cursor-pointer transition-colors ${
                                      activeOptionIndex === idx ? 'bg-brand-50/60 font-medium' : 'hover:bg-neutral-50'
                                    }`}
                                  >
                                    <td className="py-2 px-3 font-bold text-neutral-900 flex items-center gap-1.5">
                                      <span className={`w-2 h-2 rounded-full ${isConfigured ? 'bg-emerald-500' : 'bg-neutral-300'}`}></span>
                                      {o.name}
                                    </td>
                                    <td className="py-2 px-3 text-neutral-700">${fin.initial_cost || 0}</td>
                                    <td className="py-2 px-3 text-neutral-700">${fin.monthly_cost || 0}</td>
                                    <td className="py-2 px-3 text-emerald-600 font-semibold">+${fin.expected_savings || fin.expected_income || 0}</td>
                                    <td className="py-2 px-3 text-neutral-700">${fin.maintenance_cost || 0}</td>
                                    <td className="py-2 px-3 text-right">
                                      {isConfigured ? (
                                        <span className="text-[10px] bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full">
                                          Applied ✓
                                        </span>
                                      ) : (
                                        <span className="text-[10px] bg-neutral-100 text-neutral-500 font-medium px-2 py-0.5 rounded-full">
                                          Not Set
                                        </span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Step 8: Review & Confirm */}
                  {wizardStep === 8 && (
                    <div className="space-y-4 animate-fade-in text-xs">
                      <div className="flex items-center justify-between">
                        <h3 className="font-bold text-base text-neutral-950">Step 8: Review & Finalize</h3>
                        <span className="bg-emerald-50 text-emerald-700 font-bold px-2.5 py-1 rounded-full text-[10px] border border-emerald-200">
                          Ready for Calculation
                        </span>
                      </div>

                      {/* Decision Overview Box */}
                      <div className="bg-neutral-50 p-4 border rounded-xl space-y-2">
                        <div className="flex justify-between items-start">
                          <div>
                            <h4 className="font-bold text-sm text-neutral-950">{wizardData.title || 'Untitled Decision'}</h4>
                            <p className="text-neutral-600 mt-0.5">{wizardData.description || 'No description provided.'}</p>
                          </div>
                          <div className="flex gap-1.5 shrink-0">
                            <span className="bg-neutral-200 text-neutral-800 font-semibold px-2 py-0.5 rounded text-[10px] uppercase">
                              {wizardData.category}
                            </span>
                            <span className="bg-amber-100 text-amber-800 font-semibold px-2 py-0.5 rounded text-[10px] uppercase">
                              {wizardData.importance} Priority
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Summary Grid: Options & Criteria */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        {/* Options Summary */}
                        <div className="border rounded-xl p-3 bg-white space-y-2">
                          <h5 className="font-bold text-neutral-800 flex items-center justify-between">
                            <span>Options to Compare ({wizardData.options.length})</span>
                          </h5>
                          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                            {wizardData.options.map((opt: any) => (
                              <div key={opt.id} className="p-2.5 bg-neutral-50 rounded-lg border text-xs space-y-1">
                                <div className="flex justify-between font-bold text-neutral-900">
                                  <span>{opt.name}</span>
                                  <span className="text-brand-600">${opt.estimated_cost || opt.financials?.initial_cost || 0}</span>
                                </div>
                                <div className="flex gap-2 text-[10px] text-neutral-600">
                                  <span>✓ {(opt.pros_cons || []).filter((p: any) => p.is_pro).length} Pros</span>
                                  <span>•</span>
                                  <span>⚠ {(opt.pros_cons || []).filter((p: any) => !p.is_pro).length} Cons</span>
                                  <span>•</span>
                                  <span>⚡ {(opt.risks || []).length} Risks</span>
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Criteria Breakdown */}
                        <div className="border rounded-xl p-3 bg-white space-y-2">
                          <h5 className="font-bold text-neutral-800 flex items-center justify-between">
                            <span>Criteria & Weights ({wizardData.criteria.length})</span>
                            <span className="text-[10px] text-neutral-500 font-normal">
                              Total: {wizardData.criteria.reduce((a: number, b: any) => a + (Number(b.weight) || 0), 0)}%
                            </span>
                          </h5>
                          <div className="space-y-1.5 max-h-48 overflow-y-auto pr-1">
                            {wizardData.criteria.map((c: any) => (
                              <div key={c.id} className="flex justify-between items-center p-2 bg-neutral-50 rounded-lg border text-xs">
                                <span className="font-medium text-neutral-900">{c.name}</span>
                                <span className="font-bold text-brand-600 bg-brand-50 px-2 py-0.5 rounded border border-brand-100">{c.weight}%</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>

                      {/* Financials Overview Table if any financials provided */}
                      {wizardData.options.some((o: any) => o.financials && Object.values(o.financials).some((v: any) => Number(v) > 0)) && (
                        <div className="border rounded-xl p-3 bg-white space-y-2">
                          <h5 className="font-bold text-neutral-800">Financial Overview</h5>
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-xs border-collapse">
                              <thead>
                                <tr className="border-b bg-neutral-50 text-neutral-600 font-semibold">
                                  <th className="py-1.5 px-2">Option</th>
                                  <th className="py-1.5 px-2">Initial Cost</th>
                                  <th className="py-1.5 px-2">Monthly Cost</th>
                                  <th className="py-1.5 px-2">Savings / Inc</th>
                                  <th className="py-1.5 px-2">Maintenance</th>
                                </tr>
                              </thead>
                              <tbody>
                                {wizardData.options.map((opt: any) => {
                                  const fin = opt.financials || {};
                                  return (
                                    <tr key={opt.id} className="border-b last:border-0 hover:bg-neutral-50/50">
                                      <td className="py-1.5 px-2 font-bold text-neutral-900">{opt.name}</td>
                                      <td className="py-1.5 px-2 text-neutral-700">${fin.initial_cost || 0}</td>
                                      <td className="py-1.5 px-2 text-neutral-700">${fin.monthly_cost || 0}</td>
                                      <td className="py-1.5 px-2 text-emerald-600 font-medium">+${fin.expected_savings || fin.expected_income || 0}</td>
                                      <td className="py-1.5 px-2 text-neutral-700">${fin.maintenance_cost || 0}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      <div className="p-3 bg-brand-50 border border-brand-200 rounded-xl text-brand-900 text-xs flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-brand-600 shrink-0" />
                        <span>
                          Click <strong>Calculate & Generate Recommendation</strong> below to run weighted scoring algorithms, risk analysis, and generate AI insights.
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Wizard Stepper Controls */}
                  <div className="mt-8 pt-4 border-t flex justify-between">
                    <button 
                      disabled={wizardStep === 1}
                      onClick={() => setWizardStep(wizardStep - 1)}
                      className="px-4 py-1.5 border rounded-lg text-xs font-bold disabled:opacity-50 hover:bg-neutral-50"
                    >
                      Back
                    </button>

                    {wizardStep < 8 ? (
                      <button 
                        onClick={() => {
                          if (wizardStep === 1 && !wizardData.title.trim()) {
                            showToast('Please enter a decision title.', 'error');
                            return;
                          }
                          if (wizardStep === 2 && wizardData.options.length < 2) {
                            showToast('Please add at least 2 options.', 'error');
                            return;
                          }
                          if (wizardStep === 3 && wizardData.criteria.length === 0) {
                            showToast('Please define at least 1 criterion.', 'error');
                            return;
                          }
                          if (wizardStep === 6) {
                            setActiveOptionIndex(0);
                            const firstOpt = wizardData.options[0];
                            if (firstOpt) {
                              const fin = firstOpt.financials || {};
                              setFinancialInputs({
                                initial_cost: String(fin.initial_cost || firstOpt.estimated_cost || ''),
                                monthly_cost: String(fin.monthly_cost || ''),
                                annual_cost: String(fin.annual_cost || ''),
                                expected_income: String(fin.expected_income || ''),
                                expected_savings: String(fin.expected_savings || ''),
                                maintenance_cost: String(fin.maintenance_cost || '')
                              });
                            }
                          }
                          if (wizardStep === 7) {
                            applyFinancials(true);
                            return;
                          }
                          setWizardStep(wizardStep + 1);
                        }}
                        className="bg-brand-500 text-white px-5 py-1.5 rounded-lg text-xs font-bold hover:bg-brand-600"
                      >
                        Continue
                      </button>
                    ) : (
                      <button 
                        onClick={saveAndCalculateDecision}
                        className="bg-emerald-600 text-white px-6 py-2 rounded-lg text-xs font-bold hover:bg-emerald-700 shadow flex items-center gap-1.5 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        Calculate & Generate Recommendation
                      </button>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 3. DECISION HISTORY MODULE */}
            {currentPage === 'history' && (
              <div className="space-y-6">
                <div className="flex justify-between items-center">
                  <div>
                    <h1 className="text-xl font-bold text-neutral-900">My Decisions</h1>
                  </div>
                  <button onClick={startNewDecision} className="bg-brand-500 text-white text-xs font-semibold px-3 py-1.5 rounded-lg">
                    + New
                  </button>
                </div>

                <div className="space-y-3">
                  {decisions.map(d => (
                    <div key={d.id} className="bg-white border border-neutral-200 rounded-xl p-4 shadow-sm flex flex-col justify-between space-y-2">
                      <div className="flex justify-between items-start">
                        <span className={`px-2 py-0.5 rounded-full text-[8px] font-bold ${
                          CATEGORIES.find(c => c.value === d.category)?.color || 'bg-neutral-100'
                        }`}>{d.category.toUpperCase()}</span>
                        <span className="text-[10px] text-neutral-700 font-medium">{new Date(d.created_at).toLocaleDateString()}</span>
                      </div>
                      <h3 className="font-bold text-sm text-neutral-900 hover:text-brand-600 cursor-pointer" onClick={() => { setSelectedDecision(d); setCurrentPage('details'); }}>{d.title}</h3>
                      <div className="flex justify-between items-center pt-2 border-t text-xs">
                        <button onClick={() => deleteDecision(d.id)} className="text-neutral-700 hover:text-rose-600">Delete</button>
                        <button onClick={() => { setSelectedDecision(d); setCurrentPage('details'); }} className="text-brand-600 font-bold">Open →</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 4. RECOMMENDATION SCREEN */}
            {currentPage === 'details' && selectedDecision && (
              <div className="space-y-6 animate-fade-in">
                <div className="flex justify-between items-center border-b pb-3">
                  <div>
                    <button onClick={() => setCurrentPage('dashboard')} className="text-xs text-neutral-700 hover:underline mb-1 block">← Home</button>
                    <h1 className="text-lg font-bold text-neutral-900">{selectedDecision.title}</h1>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => {
                      setScenarioWeights(selectedDecision.criteria.reduce((acc: any, c: any) => ({ ...acc, [c.name]: c.weight }), {}));
                      setScenarioResults(null);
                      setCurrentPage('what-if');
                    }} className="bg-brand-500 text-white px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 shadow-sm">
                      <ArrowLeftRight className="w-3.5 h-3.5" /> What If?
                    </button>
                  </div>
                </div>

                {selectedDecision.recommendation ? (
                  <div className="space-y-5">
                    
                    {/* Top choice summary */}
                    <div className="bg-white border rounded-xl p-5 shadow-sm space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-[10px] uppercase font-bold text-neutral-700">🏆 Recommended</span>
                        <span className="px-2 py-0.5 bg-success-50 text-success-700 rounded-full text-[10px] font-bold">
                          {selectedDecision.recommendation.confidence}
                        </span>
                      </div>
                      <h2 className="text-xl font-extrabold text-neutral-900">
                        {selectedDecision.options.find((o: any) => o.id === (selectedDecision.recommendation.recommended_option_id || selectedDecision.recommendation.recommended_option))?.name || 'MacBook Pro 16"'}
                      </h2>
                      <div className="flex items-baseline gap-1 text-sm text-neutral-700">
                        <span className="text-2xl font-extrabold text-neutral-900">{selectedDecision.recommendation.overall_score || '85'}</span>
                        <span>/100 score</span>
                      </div>
                    </div>

                    {/* Why? reasons */}
                    <div className="bg-white border rounded-xl p-4 shadow-sm space-y-2 text-xs">
                      <h4 className="font-bold text-neutral-950">Why this recommendation?</h4>
                      <ul className="space-y-2 list-disc pl-4 text-neutral-700">
                        {JSON.parse(selectedDecision.recommendation.explanation || '[]').map((reason: string, idx: number) => (
                          <li key={idx}>{reason}</li>
                        ))}
                      </ul>
                    </div>

                    {/* Swipeable Mobile Comparison Cards */}
                    <div className="bg-white border rounded-xl p-4 shadow-sm space-y-3">
                      <div className="flex justify-between items-center">
                        <h4 className="font-bold text-xs text-neutral-700 uppercase tracking-wider">Compare Options</h4>
                        <div className="flex items-center gap-2">
                          <button 
                            disabled={activeComparisonIndex === 0} 
                            onClick={() => setActiveComparisonIndex(activeComparisonIndex - 1)}
                            className="p-1 border rounded disabled:opacity-30"
                          >
                            <ChevronLeft className="w-4 h-4" />
                          </button>
                          <span className="text-xs font-bold">{activeComparisonIndex + 1}/{selectedDecision.options.length}</span>
                          <button 
                            disabled={activeComparisonIndex === selectedDecision.options.length - 1} 
                            onClick={() => setActiveComparisonIndex(activeComparisonIndex + 1)}
                            className="p-1 border rounded disabled:opacity-30"
                          >
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Selected option comparison details */}
                      {selectedDecision.options[activeComparisonIndex] && (
                        <div className="p-3 bg-neutral-50 rounded-xl space-y-2 animate-fade-in">
                          <h5 className="font-extrabold text-sm text-neutral-900">{selectedDecision.options[activeComparisonIndex].name}</h5>
                          <div className="space-y-1.5 text-xs text-neutral-700">
                            {selectedDecision.criteria.map((c: any) => {
                              const scoreObj = selectedDecision.options[activeComparisonIndex].scores.find((s: any) => s.criterion_id === c.id) || { score: 5 };
                              return (
                                <div key={c.id} className="flex justify-between">
                                  <span>{c.name}</span>
                                  <span className="font-bold">{scoreObj.score}/10</span>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>

                    {/* AI assistant chat bubble */}
                    <div className="bg-white border rounded-xl p-4 shadow-sm space-y-3 text-xs">
                      <h4 className="font-bold text-neutral-950">AI Assistant</h4>
                      <div className="h-32 border rounded-lg bg-neutral-50 overflow-y-auto p-2 space-y-1.5">
                        {aiChatHistory.map((msg, i) => (
                          <div key={i} className={`p-1.5 rounded-lg ${msg.sender === 'user' ? 'bg-brand-50 text-brand-700 text-right ml-4' : 'bg-white border mr-4'}`}>
                            {msg.text}
                          </div>
                        ))}
                        {aiLoading && <div className="text-neutral-500 italic animate-pulse mt-1">Thinking...</div>}
                      </div>
                      <div className="flex gap-2">
                        <input 
                          type="text" 
                          placeholder="Ask AI a question..." 
                          value={aiQuestion}
                          onChange={e => setAiQuestion(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && sendAiMessage()}
                          className="flex-1 px-3 py-1.5 border rounded-lg"
                        />
                        <button onClick={sendAiMessage} className="bg-brand-500 text-white px-3 py-1.5 rounded-lg font-bold">Ask</button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="bg-white border rounded-xl p-8 text-center text-xs">
                    <p className="text-neutral-700 mb-4">No recommendation compiled yet.</p>
                    <button onClick={saveAndCalculateDecision} className="bg-brand-500 text-white px-4 py-2 rounded-lg font-bold">Calculate Recommendation</button>
                  </div>
                )}
              </div>
            )}



            {/* 6. ANALYTICS & INSIGHTS VIEW */}
            {currentPage === 'insights' && (() => {
              const dynInsights = getDynamicInsights();
              return (
                <div className="space-y-6 animate-fade-in text-xs">
                  <div>
                    <h1 className="text-xl font-bold text-neutral-900">Analytics & Insights</h1>
                    <p className="text-neutral-700">Real-time category distribution and status tracking metrics.</p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-2">
                      <h4 className="font-bold text-neutral-700 uppercase text-[10px]">Total Decisions</h4>
                      <p className="text-3xl font-extrabold text-brand-600">{dynInsights.total_decisions}</p>
                      <p className="text-neutral-700">Decisions logged on platform</p>
                    </div>
                    <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-2">
                      <h4 className="font-bold text-neutral-700 uppercase text-[10px]">Completed</h4>
                      <p className="text-3xl font-extrabold text-success-600">{dynInsights.completed_decisions}</p>
                      <p className="text-neutral-700">Decisions with recommendations</p>
                    </div>
                    <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-2">
                      <h4 className="font-bold text-neutral-700 uppercase text-[10px]">In Progress</h4>
                      <p className="text-3xl font-extrabold text-amber-600">{dynInsights.in_progress}</p>
                      <p className="text-neutral-700">Drafts and current runs</p>
                    </div>
                  </div>

                  <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-4">
                    <h3 className="font-bold text-neutral-700 uppercase tracking-wider">Decisions by Category</h3>
                    <div className="space-y-3">
                      {dynInsights.categories_data.map((cat: any, i: number) => (
                        <div key={i} className="space-y-1">
                          <div className="flex justify-between font-semibold text-neutral-800">
                            <span>{cat.name}</span>
                            <span>{cat.value} decisions</span>
                          </div>
                          <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                            <div className="bg-[#E8A34A] h-full" style={{ width: `${dynInsights.total_decisions > 0 ? (cat.value / dynInsights.total_decisions) * 100 : 0}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* 7. PROFILE SETTINGS */}
            {currentPage === 'profile' && (
              <div className="space-y-6 max-w-xl mx-auto text-xs">
                <div>
                  <h1 className="text-xl font-bold text-neutral-900">Profile & Preferences</h1>
                  <p className="text-neutral-700">Manage account preferences and connection sync endpoints.</p>
                </div>

                <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm space-y-4">
                  <h3 className="font-bold text-neutral-950 text-sm">Account details</h3>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-[#767F9E] text-white rounded-full flex items-center justify-center text-sm font-bold uppercase">
                      {user.full_name?.charAt(0)}
                    </div>
                    <div>
                      <h4 className="font-bold text-neutral-950">{user.full_name}</h4>
                      <p className="text-neutral-700">{user.email}</p>
                    </div>
                  </div>
                </div>


                <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm">
                  <button onClick={handleLogout} className="w-full bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold py-2 rounded-xl transition-colors flex items-center justify-center gap-1.5">
                    <LogOut className="w-4 h-4" /> Log Out Account
                  </button>
                </div>
              </div>
            )}

            {currentPage === 'admin' && (
              !adminData ? (
                <div className="flex flex-col items-center justify-center py-20 space-y-4 animate-fade-in">
                  <div className="w-12 h-12 border-4 border-[#E8A34A] border-t-transparent rounded-full animate-spin" />
                  <p className="text-neutral-600 font-semibold">Loading admin dashboard…</p>
                  <button
                    onClick={() => loadAdminData()}
                    className="mt-2 px-4 py-2 bg-[#E8A34A] text-white text-xs font-bold rounded-xl"
                  >
                    Retry
                  </button>
                </div>
              ) : (
              <div className="space-y-6 animate-fade-in text-xs">
                {/* Greeting section */}
                <div>
                  <h1 className="text-xl font-bold text-neutral-900">Good afternoon, Admin! 👋</h1>
                  <p className="text-neutral-700">Here's what's happening with your platform today.</p>
                </div>

                {/* 4 Stats Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="bg-white border border-neutral-200/60 rounded-2xl p-4 shadow-sm space-y-1">
                    <div className="flex justify-between items-center text-neutral-600">
                      <span className="text-[10px] font-bold uppercase tracking-wider">Total Users</span>
                      <div className="p-1.5 bg-brand-50 text-[#767F9E] rounded-lg">
                        <User className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-xl font-extrabold text-neutral-950">{adminData.total_users || '1,248'}</h3>
                    <p className="text-[9px] font-bold text-success-600">↑ 16.3%</p>
                  </div>
                  <div className="bg-white border border-neutral-200/60 rounded-2xl p-4 shadow-sm space-y-1">
                    <div className="flex justify-between items-center text-neutral-600">
                      <span className="text-[10px] font-bold uppercase tracking-wider">Total Decisions</span>
                      <div className="p-1.5 bg-brand-50 text-[#767F9E] rounded-lg">
                        <History className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-xl font-extrabold text-neutral-950">{adminData.total_decisions || '3,682'}</h3>
                    <p className="text-[9px] font-bold text-success-600">↑ 20.5%</p>
                  </div>
                  <div className="bg-white border border-neutral-200/60 rounded-2xl p-4 shadow-sm space-y-1">
                    <div className="flex justify-between items-center text-neutral-600">
                      <span className="text-[10px] font-bold uppercase tracking-wider">Completed Decisions</span>
                      <div className="p-1.5 bg-success-50 text-success-600 rounded-lg">
                        <CheckCircle2 className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-xl font-extrabold text-neutral-950">{adminData.completed_decisions || '2,512'}</h3>
                    <p className="text-[9px] font-bold text-success-600">↑ 19.8%</p>
                  </div>
                  <div className="bg-white border border-neutral-200/60 rounded-2xl p-4 shadow-sm space-y-1">
                    <div className="flex justify-between items-center text-neutral-600">
                      <span className="text-[10px] font-bold uppercase tracking-wider">In Progress</span>
                      <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
                        <PlusCircle className="w-4 h-4" />
                      </div>
                    </div>
                    <h3 className="text-xl font-extrabold text-neutral-950">{adminData.in_progress ?? decisions.filter((d: any) => d.status !== 'completed').length}</h3>
                    <p className="text-[9px] font-bold text-amber-600">Drafts &amp; active runs</p>
                  </div>
                </div>

                {/* Two Column Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Left Column (Wider) */}
                  <div className="lg:col-span-2 space-y-6">
                    {/* Decisions Overview Line Chart */}
                    <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="text-sm font-bold text-neutral-950">Decisions Overview</h3>
                        <span className="text-[10px] border px-2 py-1 rounded-xl font-semibold bg-neutral-50">This Month</span>
                      </div>
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={[
                            { name: 'May 1', Completed: 120, 'In Progress': 80 },
                            { name: 'May 7', Completed: 150, 'In Progress': 110 },
                            { name: 'May 14', Completed: 200, 'In Progress': 140 },
                            { name: 'May 21', Completed: 240, 'In Progress': 160 },
                            { name: 'May 28', Completed: 310, 'In Progress': 190 },
                          ]}>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f0f0f0" />
                            <XAxis dataKey="name" stroke="#888888" fontSize={9} tickLine={false} />
                            <YAxis stroke="#888888" fontSize={9} tickLine={false} />
                            <Tooltip />
                            <Legend iconType="circle" iconSize={8} wrapperStyle={{ fontSize: '10px' }} />
                            <Line type="monotone" dataKey="Completed" stroke="#4F46E5" strokeWidth={2} dot={{ r: 3 }} />
                            <Line type="monotone" dataKey="In Progress" stroke="#E8A34A" strokeWidth={2} dot={{ r: 3 }} />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    </div>

                    {/* Recent Decisions Table — real data from backend */}
                    <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="text-sm font-bold text-neutral-950">Recent Decisions</h3>
                        <button onClick={() => setCurrentPage('decisions-manage')} className="text-[10px] text-brand-600 font-bold hover:underline">View All</button>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b text-neutral-700">
                              <th className="py-2 font-bold">Decision Title</th>
                              <th className="py-2 font-bold">User</th>
                              <th className="py-2 font-bold">Status</th>
                              <th className="py-2 font-bold">Score</th>
                              <th className="py-2 font-bold">Date</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y text-neutral-800">
                            {(adminData.recent_decisions && adminData.recent_decisions.length > 0
                              ? adminData.recent_decisions
                              : decisions.slice(0, 10).map((d: any) => ({
                                  title: d.title,
                                  user: user?.full_name || '—',
                                  status: d.status,
                                  score: d.recommendation ? `${Math.round(d.recommendation.overall_score)}/100` : '—',
                                  created_at: new Date(d.created_at || Date.now()).toLocaleDateString('en-US', { month: 'short', day: '2-digit', year: 'numeric' }),
                                }))
                            ).map((row: any, i: number) => (
                              <tr key={i} className="hover:bg-neutral-50/50">
                                <td className="py-2.5 font-medium">{row.title}</td>
                                <td className="py-2.5">{row.user}</td>
                                <td className="py-2.5">
                                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold capitalize ${
                                    row.status === 'completed' ? 'bg-success-50 text-success-700' : 'bg-amber-50 text-amber-700'
                                  }`}>{row.status?.replace('_', ' ')}</span>
                                </td>
                                <td className="py-2.5 font-bold">{row.score}</td>
                                <td className="py-2.5 text-neutral-700">{row.created_at}</td>
                              </tr>
                            ))}
                            {(!adminData.recent_decisions || adminData.recent_decisions.length === 0) && decisions.length === 0 && (
                              <tr><td colSpan={5} className="py-6 text-center text-neutral-400 italic">No decisions logged yet.</td></tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Bottom Flex row: Top Categories & User Growth */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Top Categories */}
                      <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm space-y-4">
                        <div className="flex justify-between items-center">
                          <h3 className="text-sm font-bold text-neutral-950">Top Categories</h3>
                          <span className="text-[10px] border px-2 py-1 rounded-xl font-semibold bg-neutral-50">This Month</span>
                        </div>
                        <div className="space-y-3 font-semibold text-neutral-800 text-[10px]">
                          {[
                            { name: 'Career', count: 1245, color: '#4F46E5' },
                            { name: 'Financial', count: 1102, color: '#E8A34A' },
                            { name: 'Personal', count: 789, color: '#9CA3AF' },
                            { name: 'Health', count: 356, color: '#10B981' },
                            { name: 'Other', count: 190, color: '#F43F5E' }
                          ].map((cat, i) => (
                            <div key={i} className="space-y-1">
                              <div className="flex justify-between">
                                <span>{cat.name}</span>
                                <span>{cat.count.toLocaleString()}</span>
                              </div>
                              <div className="w-full bg-neutral-100 h-2 rounded-full overflow-hidden">
                                <div className="h-full" style={{ backgroundColor: cat.color, width: `${Math.min(100, (cat.count / 1500) * 100)}%` }} />
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>

                      {/* User Growth Bar Chart — real total users from backend */}
                      <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm space-y-4">
                        <div className="flex justify-between items-center">
                          <h3 className="text-sm font-bold text-neutral-950">User Growth</h3>
                          <span className="text-[10px] border px-2 py-1 rounded-xl font-semibold bg-neutral-50">Total</span>
                        </div>
                        <div className="flex items-baseline justify-between mb-2">
                          <span className="text-lg font-extrabold text-neutral-900">
                            {adminData.total_users ?? adminUserSummary?.total ?? adminUsers.length}{' '}
                            <span className="text-xs text-neutral-700 font-semibold">Total Users</span>
                          </span>
                          <span className="text-[9px] font-bold text-success-600">
                            {adminUserSummary ? `${adminUserSummary.active} active` : `${adminUsers.filter((u: any) => u.is_active).length} active`}
                          </span>
                        </div>
                        <div className="h-32">
                          <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={[
                              { name: 'Admins', Users: adminUserSummary?.admins ?? adminUsers.filter((u: any) => u.role === 'admin').length },
                              { name: 'Active', Users: adminUserSummary?.active ?? adminUsers.filter((u: any) => u.is_active).length },
                              { name: 'Inactive', Users: adminUserSummary?.inactive ?? adminUsers.filter((u: any) => !u.is_active).length },
                            ]}>
                              <Tooltip />
                              <Bar dataKey="Users" fill="#4F46E5" radius={[4, 4, 0, 0]} />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Right Column (Narrower) */}
                  <div className="space-y-6">
                    {/* Users Overview Donut Chart — real data from adminUserSummary / adminUsers */}
                    <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm space-y-4">
                      <h3 className="text-sm font-bold text-neutral-950">Users Overview</h3>
                      {(() => {
                        const activeVal = adminUserSummary?.active ?? adminUsers.filter((u: any) => u.is_active !== false).length;
                        const inactiveVal = adminUserSummary?.inactive ?? adminUsers.filter((u: any) => u.is_active === false).length;
                        const adminVal = adminUserSummary?.admins ?? adminUsers.filter((u: any) => u.role === 'admin').length;
                        const totalVal = adminData.total_users ?? adminUserSummary?.total ?? adminUsers.length;
                        const pieData = [
                          { name: 'Active Users', value: activeVal, color: '#4F46E5' },
                          { name: 'Inactive Users', value: inactiveVal, color: '#E8A34A' },
                          { name: 'Admins', value: adminVal, color: '#10B981' },
                        ].filter(d => d.value > 0);
                        return (
                          <>
                            <div className="h-44 relative flex items-center justify-center">
                              <ResponsiveContainer width="100%" height="100%">
                                <PieChart>
                                  <Pie
                                    data={pieData.length > 0 ? pieData : [{ name: 'No data', value: 1, color: '#e5e7eb' }]}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={50}
                                    outerRadius={70}
                                    paddingAngle={4}
                                    dataKey="value"
                                  >
                                    {(pieData.length > 0 ? pieData : [{ color: '#e5e7eb' }]).map((entry, index) => (
                                      <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                  </Pie>
                                  <Tooltip />
                                </PieChart>
                              </ResponsiveContainer>
                              <div className="absolute flex flex-col items-center">
                                <span className="text-xl font-extrabold text-neutral-900">{totalVal}</span>
                                <span className="text-[9px] text-neutral-700 font-semibold uppercase tracking-wider">Total</span>
                              </div>
                            </div>
                            <div className="space-y-2 text-[10px] font-bold text-neutral-800">
                              {pieData.map((u, i) => (
                                <div key={i} className="flex justify-between items-center border-t pt-2 first:border-0 first:pt-0">
                                  <div className="flex items-center gap-2">
                                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: u.color }}></span>
                                    <span>{u.name}</span>
                                  </div>
                                  <span>{u.value} ({totalVal > 0 ? Math.round((u.value / totalVal) * 100) : 0}%)</span>
                                </div>
                              ))}
                            </div>
                          </>
                        );
                      })()}
                    </div>

                    {/* System Analytics */}
                    <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm space-y-4">
                      <h3 className="text-sm font-bold text-neutral-950">System Analytics</h3>
                      <div className="space-y-3 font-semibold text-[10px] text-neutral-800">
                        <div className="flex justify-between items-center">
                          <span>Server Uptime</span>
                          <span className="text-success-600 font-bold">99.9%</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Database Status</span>
                          <span className="text-success-600 font-bold">Healthy</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>API Response Time</span>
                          <span className="text-[#E8A34A] font-bold">120ms</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Storage Used</span>
                          <span>45%</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Monthly API Calls</span>
                          <span>78,632</span>
                        </div>
                      </div>
                    </div>

                    {/* Recent Activities Feed — real activity logs from backend */}
                    <div className="bg-white border border-neutral-200 rounded-2xl p-5 shadow-sm space-y-4">
                      <div className="flex justify-between items-center">
                        <h3 className="text-sm font-bold text-neutral-950">Recent Activities</h3>
                        <button onClick={() => loadAdminData()} className="text-[10px] text-brand-600 font-bold hover:underline">Refresh</button>
                      </div>
                      <div className="space-y-3">
                        {(adminData.logs && adminData.logs.length > 0 ? adminData.logs : []).map((log: any, i: number) => (
                          <div key={log.id || i} className="flex justify-between items-start text-[10px] border-l-2 border-brand-500 pl-3">
                            <div>
                              <h4 className="font-bold text-neutral-900">{log.action}</h4>
                              <p className="text-neutral-700 text-[9px] mt-0.5">{log.user}</p>
                            </div>
                            <span className="text-[9px] text-neutral-700 whitespace-nowrap">
                              {log.timestamp ? new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : ''}
                            </span>
                          </div>
                        ))}
                        {(!adminData.logs || adminData.logs.length === 0) && (
                          <p className="text-neutral-400 italic text-[10px] text-center py-4">No activity logs yet.</p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))}

            {/* 9. USER/ADMIN Platform Reports */}
            {(currentPage === 'reports' || currentPage === 'reports-manage') && (() => {
              const dynInsights = getDynamicInsights();
              const completedCount = decisions.filter((d: any) => d.status === 'completed').length;
              const completionRate = decisions.length > 0 ? Math.round((completedCount / decisions.length) * 100) : 0;
              
              return (
                <div className="space-y-6 animate-fade-in text-xs">
                  <div className="flex justify-between items-center">
                    <div>
                      <h1 className="text-xl font-bold text-neutral-900">Platform Reports</h1>
                      <p className="text-neutral-700">Generate and export decision analytical reports.</p>
                    </div>
                    <button 
                      onClick={() => showToast("Exporting report...", "success")}
                      className="bg-[#E8A34A] text-white font-bold px-4 py-2 rounded-xl shadow hover:bg-[#E8A34A]/90"
                    >
                      Export Report
                    </button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-2">
                      <h4 className="font-bold text-neutral-700 uppercase text-[10px]">Completion rate</h4>
                      <p className="text-3xl font-extrabold text-brand-600">{completionRate}%</p>
                      <p className="text-neutral-700">Decisions successfully completed</p>
                    </div>
                    <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-2">
                      <h4 className="font-bold text-neutral-700 uppercase text-[10px]">Average Score</h4>
                      <p className="text-3xl font-extrabold text-success-600">{dynInsights.average_score}/100</p>
                      <p className="text-neutral-700">Across all completed runs</p>
                    </div>
                    <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-2">
                      <h4 className="font-bold text-neutral-700 uppercase text-[10px]">Top Category</h4>
                      <p className="text-3xl font-extrabold text-amber-600 capitalize">{dynInsights.top_category}</p>
                      <p className="text-neutral-700">Most frequent selection</p>
                    </div>
                  </div>

                  <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-4">
                    <h3 className="text-sm font-bold text-neutral-950">Recent Decision Outcomes</h3>
                    <div className="overflow-x-auto">
                      {decisions.length === 0 ? (
                        <p className="text-neutral-500 italic py-6 text-center">No decisions logged yet.</p>
                      ) : (
                        <table className="w-full text-left border-collapse">
                          <thead>
                            <tr className="border-b text-neutral-700">
                              <th className="py-2 font-bold">Decision</th>
                              <th className="py-2 font-bold">Category</th>
                              <th className="py-2 font-bold">Status</th>
                              <th className="py-2 font-bold">Overall Score</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y text-neutral-800">
                            {decisions.map((d: any) => (
                              <tr key={d.id}>
                                <td className="py-2.5 font-bold">{d.title}</td>
                                <td className="py-2.5 capitalize">{d.category}</td>
                                <td className="py-2.5 capitalize">{d.status.replace('_', ' ')}</td>
                                <td className="py-2.5 font-extrabold text-brand-600">{d.recommendation ? `${Math.round(d.recommendation.overall_score)}/100` : '—'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      )}
                    </div>
                  </div>
                </div>
              );
            })()}

            {/* 9.6. WHAT-IF SCENARIO SIMULATOR (USER VIEW) */}
            {currentPage === 'what-if' && (
              <div className="space-y-6 animate-fade-in text-xs">
                <div>
                  <h1 className="text-xl font-bold text-neutral-900">What-If Scenario Simulator</h1>
                  <p className="text-neutral-700">Simulate how changing the importance (weight) of different criteria affects your recommended decision.</p>
                </div>

                <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-4">
                  <label className="block font-bold text-neutral-700">Select a Decision to Simulate</label>
                  <select 
                    value={scenarioResults?.decisionId || ""}
                    onChange={(e) => {
                      const sel = decisions.find((d: any) => d.id === parseInt(e.target.value));
                      if (sel) {
                        const initWeights: any = {};
                        sel.criteria.forEach((c: any) => {
                          initWeights[c.id] = c.weight;
                        });
                        setScenarioWeights(initWeights);
                        runWeightsSimulation(sel, initWeights);
                      }
                    }} 
                    className="w-full px-3 py-2 border rounded-xl"
                  >
                    <option value="">-- Choose Completed Decision --</option>
                    {decisions.filter((d: any) => d.options && d.options.length > 0).map((d: any) => (
                      <option key={d.id} value={d.id}>{d.title}</option>
                    ))}
                  </select>
                </div>

                {scenarioResults && (
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Sliders panel */}
                    <div className="lg:col-span-1 bg-white border rounded-2xl p-5 shadow-sm space-y-4">
                      <h3 className="text-sm font-bold text-neutral-950">Adjust Criteria Weights</h3>
                      <div className="space-y-3">
                        {scenarioResults.criteria.map((crit: any) => (
                          <div key={crit.id} className="space-y-1">
                            <div className="flex justify-between font-bold text-neutral-800 text-[10px]">
                              <span>{crit.name}</span>
                              <span>{scenarioWeights[crit.id]}%</span>
                            </div>
                            <input 
                              type="range" 
                              min="0" 
                              max="100" 
                              value={scenarioWeights[crit.id] || 0} 
                              onChange={(e) => {
                                const newW = { ...scenarioWeights, [crit.id]: parseInt(e.target.value) };
                                setScenarioWeights(newW);
                                const sel = decisions.find((d: any) => d.id === scenarioResults.decisionId);
                                if (sel) runWeightsSimulation(sel, newW);
                              }}
                              className="w-full accent-[#E8A34A]" 
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Chart & Results panel */}
                    <div className="lg:col-span-2 bg-white border rounded-2xl p-5 shadow-sm space-y-4">
                      <h3 className="text-sm font-bold text-neutral-950">Simulated Recommendation</h3>
                      
                      <div className="p-4 bg-amber-50 border border-amber-100 rounded-xl flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-[#E8A34A] text-white flex items-center justify-center font-bold text-sm">🏆</div>
                        <div>
                          <h4 className="font-bold text-xs text-neutral-900">Recommended Option: {scenarioResults.winner?.name || '—'}</h4>
                          <p className="text-[10px] text-neutral-700 mt-0.5">Overall Score: {scenarioResults.winner?.score || 0}/100</p>
                        </div>
                      </div>

                      {/* Bar chart of simulated scores */}
                      <div className="h-56">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={scenarioResults.options}>
                            <XAxis dataKey="name" fontSize={9} />
                            <YAxis fontSize={9} />
                            <Tooltip />
                            <Bar dataKey="score" fill="#767F9E" radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* 10. SAVED COMPARISONS PAGE */}
            {currentPage === 'saved-comparisons' && (
              <div className="space-y-6 animate-fade-in text-xs">
                <div>
                  <h1 className="text-xl font-bold text-neutral-900">Decision Comparisons</h1>
                  <p className="text-neutral-700">Select multiple decisions below to compare their parameters, recommendations, and scores side-by-side.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  {/* Select decisions panel */}
                  <div className="lg:col-span-1 bg-white border rounded-2xl p-5 shadow-sm space-y-4">
                    <h3 className="text-sm font-bold text-neutral-950">Select Decisions to Compare</h3>
                    <div className="space-y-2">
                      {decisions.length === 0 ? (
                        <p className="text-neutral-500 italic">No decisions logged yet.</p>
                      ) : (
                        decisions.map((d: any) => (
                          <label key={d.id} className="flex items-start gap-2.5 p-2 border rounded-xl hover:bg-neutral-50 cursor-pointer">
                            <input 
                              type="checkbox" 
                              checked={compareIds.includes(d.id)}
                              onChange={(e) => {
                                if (e.target.checked) {
                                  setCompareIds([...compareIds, d.id]);
                                } else {
                                  setCompareIds(compareIds.filter(id => id !== d.id));
                                }
                              }}
                              className="mt-0.5 accent-[#E8A34A] w-4 h-4 rounded" 
                            />
                            <div>
                              <span className="font-bold text-neutral-900 block">{d.title}</span>
                              <span className="text-[10px] text-neutral-700 capitalize">{d.category} • {d.status}</span>
                            </div>
                          </label>
                        ))
                      )}
                    </div>
                  </div>

                  {/* Comparison matrix panel */}
                  <div className="lg:col-span-2 bg-white border rounded-2xl p-5 shadow-sm space-y-4 overflow-x-auto">
                    <h3 className="text-sm font-bold text-neutral-950">Comparison Matrix</h3>
                    
                    {compareIds.length < 2 ? (
                      <div className="text-center py-12 text-neutral-500 italic">
                        Select at least two decisions from the list to display the comparison matrix.
                      </div>
                    ) : (
                      <table className="w-full border-collapse text-left text-xs">
                        <thead>
                          <tr className="border-b">
                            <th className="py-2.5 font-bold text-neutral-700 w-24">Feature</th>
                            {compareIds.map(id => {
                              const d = decisions.find((x: any) => x.id === id);
                              return (
                                <th key={id} className="py-2.5 font-extrabold text-neutral-950 px-3 border-l min-w-[120px]">
                                  {d?.title}
                                </th>
                              );
                            })}
                          </tr>
                        </thead>
                        <tbody className="divide-y text-neutral-800">
                          <tr>
                            <td className="py-2 font-bold text-neutral-700">Category</td>
                            {compareIds.map(id => {
                              const d = decisions.find((x: any) => x.id === id);
                              return <td key={id} className="py-2 px-3 border-l capitalize">{d?.category}</td>;
                            })}
                          </tr>
                          <tr>
                            <td className="py-2 font-bold text-neutral-700">Status</td>
                            {compareIds.map(id => {
                              const d = decisions.find((x: any) => x.id === id);
                              return <td key={id} className="py-2 px-3 border-l capitalize">{d?.status.replace('_', ' ')}</td>;
                            })}
                          </tr>
                          <tr>
                            <td className="py-2 font-bold text-neutral-700">Options Count</td>
                            {compareIds.map(id => {
                              const d = decisions.find((x: any) => x.id === id);
                              return <td key={id} className="py-2 px-3 border-l font-semibold">{d?.options?.length || 0} options</td>;
                            })}
                          </tr>
                          <tr>
                            <td className="py-2 font-bold text-neutral-700">Recommendation</td>
                            {compareIds.map(id => {
                              const d = decisions.find((x: any) => x.id === id);
                              const winner = d?.recommendation ? d.options.find((o: any) => o.id === d.recommendation.recommended_option_id) : null;
                              return <td key={id} className="py-2 px-3 border-l font-extrabold text-brand-600">{winner?.name || '—'}</td>;
                            })}
                          </tr>
                          <tr>
                            <td className="py-2 font-bold text-neutral-700">Overall Score</td>
                            {compareIds.map(id => {
                              const d = decisions.find((x: any) => x.id === id);
                              return <td key={id} className="py-2 px-3 border-l font-extrabold text-success-600">{d?.recommendation ? `${Math.round(d.recommendation.overall_score)}/100` : '—'}</td>;
                            })}
                          </tr>
                          <tr>
                            <td className="py-2 font-bold text-neutral-700">Created Date</td>
                            {compareIds.map(id => {
                              const d = decisions.find((x: any) => x.id === id);
                              return <td key={id} className="py-2 px-3 border-l text-neutral-700">{new Date(d?.created_at || Date.now()).toLocaleDateString()}</td>;
                            })}
                          </tr>
                        </tbody>
                      </table>
                    )}
                  </div>
                </div>
              </div>
            )}

            {/* 11. NOTIFICATIONS PAGE */}
            {(currentPage === 'notifications' || currentPage === 'notifications-admin') && (
              <div className="space-y-6 animate-fade-in text-xs">
                <div className="flex justify-between items-center">
                  <div>
                    <h1 className="text-xl font-bold text-neutral-900">Notifications</h1>
                    <p className="text-neutral-700">Stay updated with activity and system alerts.</p>
                  </div>
                  <button onClick={() => showToast("Cleared all notifications", "info")} className="text-[10px] text-rose-600 font-bold hover:underline">Clear All</button>
                </div>
                <div className="bg-white border rounded-2xl p-4 shadow-sm divide-y">
                  {[
                    { id: 1, title: 'Welcome to Decision Assistant', body: 'Start using our AI assistant or wizard builder.', date: 'Just now', type: 'info' },
                    { id: 2, title: 'New Template Available', body: 'The admin added a Laptop Purchase template.', date: '1 day ago', type: 'system' }
                  ].map((notif) => (
                    <div key={notif.id} className="py-3 flex justify-between items-start gap-4">
                      <div>
                        <h4 className="font-bold text-neutral-950 text-xs">{notif.title}</h4>
                        <p className="text-neutral-700 mt-0.5">{notif.body}</p>
                      </div>
                      <span className="text-[10px] text-neutral-700 shrink-0">{notif.date}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 12. SETTINGS PAGE */}
            {(currentPage === 'settings' || currentPage === 'settings-admin') && (
              <div className="space-y-6 animate-fade-in text-xs max-w-2xl mx-auto">
                <div>
                  <h1 className="text-xl font-bold text-neutral-900">Settings</h1>
                  <p className="text-neutral-700">Manage account preferences and system options.</p>
                </div>
                <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-4">
                  <h3 className="text-sm font-bold text-neutral-950">App Configuration</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-neutral-900">Email Notifications</h4>
                        <p className="text-[10px] text-neutral-700">Receive weekly summaries of decision insights.</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-4 h-4 accent-[#E8A34A]" />
                    </div>
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-bold text-neutral-900">Developer Mode</h4>
                        <p className="text-[10px] text-neutral-700">Enable advanced debugging tools and console logs.</p>
                      </div>
                      <input type="checkbox" defaultChecked className="w-4 h-4 accent-[#E8A34A]" />
                    </div>
                    <div className="flex flex-col gap-1.5 border-t pt-3 space-y-1">
                      <label className="font-bold text-neutral-900">Backend API URL (Mobile Sync)</label>
                      <p className="text-[9px] text-neutral-700">Enter your laptop's Django server URL to fetch real-time decisions, template definitions, and analytics on your phone.</p>
                      <input 
                        type="text" 
                        value={apiUrlInput} 
                        onChange={(e) => setApiUrlInput(e.target.value)} 
                        placeholder="e.g. http://192.168.1.5:8000" 
                        className="w-full px-3 py-1.5 border rounded-xl"
                      />
                    </div>
                  </div>
                  <button 
                    onClick={() => {
                      localStorage.setItem('backend_api_url', apiUrlInput);
                      showToast("API sync server URL updated successfully!", "success");
                      loadData();
                    }} 
                    className="w-full bg-[#E8A34A] text-white font-bold py-2 rounded-xl"
                  >
                    Save Preferences
                  </button>
                </div>
              </div>
            )}
            {currentPage === 'users-manage' && (
              <div className="space-y-6 animate-fade-in text-xs">
                <div className="flex justify-between items-center">
                  <div>
                    <h1 className="text-xl font-bold text-neutral-900">User Management</h1>
                    <p className="text-neutral-700">View, edit, deactivate, or delete user accounts. Showing <strong>{adminUsers.length}</strong> registered users.</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => loadAdminData()}
                      className="border border-neutral-200 text-neutral-700 font-bold px-3 py-2 rounded-xl hover:bg-neutral-50"
                    >
                      Refresh
                    </button>
                  </div>
                </div>
                <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b text-neutral-700">
                          <th className="py-2 font-bold">Name</th>
                          <th className="py-2 font-bold">Email</th>
                          <th className="py-2 font-bold">Role</th>
                          <th className="py-2 font-bold">Status</th>
                          <th className="py-2 font-bold">Decisions</th>
                          <th className="py-2 font-bold">Joined</th>
                          <th className="py-2 font-bold">Last Login</th>
                          <th className="py-2 font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y text-neutral-800">
                        {adminUsers.length === 0 ? (
                          <tr>
                            <td colSpan={8} className="py-8 text-center text-neutral-400 italic">
                              No users found. Backend may be offline — try refreshing.
                            </td>
                          </tr>
                        ) : (
                          adminUsers.map((u: any) => {
                            const userStatus = u.status || (u.is_active === false ? 'Inactive' : 'Active');
                            return (
                              <tr key={u.id} className="hover:bg-neutral-50/50">
                                <td className="py-2.5 font-bold">{u.full_name || u.name || '—'}</td>
                                <td className="py-2.5">{u.email}</td>
                                <td className="py-2.5 capitalize">{u.role}</td>
                                <td className="py-2.5">
                                  <span className={`px-2 py-0.5 rounded-full text-[9px] font-bold ${userStatus === 'Active' ? 'bg-success-50 text-success-700' : 'bg-neutral-100 text-neutral-700'}`}>
                                    {userStatus}
                                  </span>
                                </td>
                                <td className="py-2.5 font-semibold text-center">{u.decision_count ?? '—'}</td>
                                <td className="py-2.5 text-neutral-600">{u.date_joined_display || '—'}</td>
                                <td className="py-2.5 text-neutral-600">{u.last_login_display || '—'}</td>
                                <td className="py-2.5 space-x-2">
                                  <button
                                    onClick={async () => {
                                      try {
                                        const newStatus = userStatus === 'Active' ? 'Inactive' : 'Active';
                                        await adminService.updateUserStatus(u.id, newStatus);
                                        setAdminUsers(prev => prev.map((usr: any) =>
                                          usr.id === u.id ? { ...usr, status: newStatus, is_active: newStatus === 'Active' } : usr
                                        ));
                                        showToast(`User ${newStatus === 'Active' ? 'activated' : 'deactivated'} successfully!`);
                                      } catch (e) {
                                        showToast('Failed to update user status.', 'error');
                                      }
                                    }}
                                    className="text-amber-600 font-bold hover:underline"
                                  >
                                    {userStatus === 'Active' ? 'Deactivate' : 'Activate'}
                                  </button>
                                  <button
                                    onClick={async () => {
                                      if (!confirm(`Delete user ${u.full_name || u.email}? This cannot be undone.`)) return;
                                      try {
                                        await adminService.deleteUser(u.id);
                                        setAdminUsers(prev => prev.filter((usr: any) => usr.id !== u.id));
                                        showToast('User deleted successfully!');
                                        loadAdminData();
                                      } catch (e) {
                                        showToast('Failed to delete user.', 'error');
                                      }
                                    }}
                                    className="text-rose-600 font-bold hover:underline"
                                  >
                                    Delete
                                  </button>
                                </td>
                              </tr>
                            );
                          })
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}


            {/* 14. DECISION MANAGEMENT (ADMIN ONLY) */}
            {currentPage === 'decisions-manage' && (
              <div className="space-y-6 animate-fade-in text-xs">
                <div>
                  <h1 className="text-xl font-bold text-neutral-900">Decisions Management</h1>
                  <p className="text-neutral-700">Audit, view details, or delete system-wide decisions.</p>
                </div>
                <div className="bg-white border rounded-xl p-5 shadow-sm space-y-4">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b text-neutral-700">
                          <th className="py-2 font-bold">Decision Title</th>
                          <th className="py-2 font-bold">Status</th>
                          <th className="py-2 font-bold">Created Date</th>
                          <th className="py-2 font-bold">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y text-neutral-800">
                        {decisions.map((d) => (
                          <tr key={d.id} className="hover:bg-neutral-50/50">
                            <td className="py-2.5 font-bold">{d.title}</td>
                            <td className="py-2.5">
                              <span className="bg-neutral-100 text-neutral-700 font-bold px-2 py-0.5 rounded-lg capitalize">{d.status}</span>
                            </td>
                            <td className="py-2.5 text-neutral-700">{new Date(d.created_at || Date.now()).toLocaleDateString()}</td>
                            <td className="py-2.5 space-x-2">
                              <button 
                                onClick={() => {
                                  setSelectedDecision(d);
                                  setCurrentPage('details');
                                }}
                                className="text-brand-600 font-bold hover:underline"
                              >
                                View Details
                              </button>
                              <button 
                                onClick={() => {
                                  setDecisions(prev => prev.filter(item => item.id !== d.id));
                                  showToast("Decision deleted!");
                                }}
                                className="text-rose-600 font-bold hover:underline"
                              >
                                Delete
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 15. CATEGORY MANAGEMENT (ADMIN ONLY) */}
            {currentPage === 'categories-manage' && (
              <div className="space-y-6 animate-fade-in text-xs max-w-3xl mx-auto">
                <div className="flex justify-between items-center">
                  <div>
                    <h1 className="text-xl font-bold text-neutral-900">Category Management</h1>
                    <p className="text-neutral-700">Add, edit, or delete platform decision categories.</p>
                  </div>
                  <button 
                    onClick={() => {
                      setCategoryForm({ name: '' });
                      setEditingCategory(null);
                      setCategoryModalOpen(true);
                    }}
                    className="bg-[#E8A34A] text-white font-bold px-4 py-2 rounded-xl"
                  >
                    Add Category
                  </button>
                </div>
                <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-4">
                  <div className="divide-y">
                    {adminCategories.map((cat) => (
                      <div key={cat.id} className="py-3.5 flex justify-between items-center">
                        <div>
                          <h4 className="font-bold text-neutral-950 text-xs">{cat.name}</h4>
                          <p className="text-neutral-700 text-[10px] mt-0.5">{cat.count || 0} total decisions</p>
                        </div>
                        <div className="space-x-3">
                          <button 
                            onClick={() => {
                              setCategoryForm({ name: cat.name });
                              setEditingCategory(cat);
                              setCategoryModalOpen(true);
                            }}
                            className="text-brand-600 font-bold hover:underline"
                          >
                            Edit
                          </button>
                          <button onClick={() => deleteCategory(cat.id)} className="text-rose-600 font-bold hover:underline">Delete</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 16. TEMPLATES MANAGEMENT (ADMIN ONLY) */}
            {currentPage === 'templates-manage' && (
              <div className="space-y-6 animate-fade-in text-xs">
                <div className="flex justify-between items-center">
                  <div>
                    <h1 className="text-xl font-bold text-neutral-900">Templates Management</h1>
                    <p className="text-neutral-700">Manage decision wizard templates and criteria weights.</p>
                  </div>
                  <button 
                    onClick={() => {
                      setTemplateForm({ name: '', category: 'career', description: '' });
                      setTemplateModalOpen(true);
                    }}
                    className="bg-[#E8A34A] text-white font-bold px-4 py-2 rounded-xl"
                  >
                    Create Template
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {templates.map((t) => (
                    <div key={t.id} className="bg-white border rounded-2xl p-5 shadow-sm flex flex-col justify-between space-y-3">
                      <div>
                        <h4 className="font-extrabold text-sm text-neutral-950">{t.name}</h4>
                        <span className="text-[10px] font-bold text-brand-600 capitalize bg-brand-50 px-2 py-0.5 rounded-lg inline-block mt-1">{t.category}</span>
                        <p className="text-neutral-700 mt-2">{t.description}</p>
                      </div>
                      <div className="flex justify-between border-t pt-3 mt-4">
                        <button onClick={() => showToast(`Configuring weights for: ${t.name}`)} className="text-brand-600 font-bold hover:underline">Config weights</button>
                        <button onClick={() => deleteTemplate(t.id)} className="text-rose-600 font-bold hover:underline">Delete</button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 17. SYSTEM ANALYTICS (ADMIN ONLY) */}
            {currentPage === 'system-analytics' && (
              <div className="space-y-6 animate-fade-in text-xs">
                <div>
                  <h1 className="text-xl font-bold text-neutral-900">System Analytics</h1>
                  <p className="text-neutral-700">Detailed system load, request latency, and user registration analytics.</p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Uptime Trend Line Chart */}
                  <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-700">API Response latency (24h)</h3>
                    <div className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={[
                          { name: '00:00', latency: 120 },
                          { name: '04:00', latency: 98 },
                          { name: '08:00', latency: 154 },
                          { name: '12:00', latency: 110 },
                          { name: '16:00', latency: 130 },
                          { name: '20:00', latency: 105 }
                        ]}>
                          <CartesianGrid strokeDasharray="3 3" vertical={false} />
                          <XAxis dataKey="name" fontSize={9} />
                          <YAxis fontSize={9} />
                          <Tooltip />
                          <Line type="monotone" dataKey="latency" stroke="#4F46E5" strokeWidth={2} />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  {/* Monthly Registrations Bar Chart */}
                  <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-3">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-neutral-700">Storage utilisation (MB)</h3>
                    <div className="h-48">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={[
                          { name: 'Media', Used: 180 },
                          { name: 'Database', Used: 340 },
                          { name: 'Cache', Used: 90 },
                          { name: 'Static files', Used: 210 }
                        ]}>
                          <XAxis dataKey="name" fontSize={9} />
                          <YAxis fontSize={9} />
                          <Tooltip />
                          <Bar dataKey="Used" fill="#E8A34A" radius={[4, 4, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 18. AI ASSISTANT LOGS (ADMIN ONLY) */}
            {currentPage === 'ai-logs' && (
              <div className="space-y-6 animate-fade-in text-xs">
                <div>
                  <h1 className="text-xl font-bold text-neutral-900">AI Assistant Audit Logs</h1>
                  <p className="text-neutral-700">Audit user requests, categorized intents, and chatbot responses.</p>
                </div>
                <div className="bg-white border rounded-2xl p-5 shadow-sm">
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="border-b text-neutral-700">
                          <th className="py-2 font-bold">User Email</th>
                          <th className="py-2 font-bold">Message</th>
                          <th className="py-2 font-bold">Classified Intent</th>
                          <th className="py-2 font-bold">Timestamp</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y text-neutral-800">
                        {[
                          { id: 1, email: 'john@gmail.com', msg: 'Explain weighted scoring', intent: 'WEIGHTED_SCORING', time: '10 mins ago' },
                          { id: 2, email: 'sarah@gmail.com', msg: 'What is admin module', intent: 'ADMIN_MODULE', time: '30 mins ago' },
                          { id: 3, email: 'john@gmail.com', msg: 'How to calculate risk', intent: 'RISK_ASSESSMENT', time: '1 hour ago' }
                        ].map((log) => (
                          <tr key={log.id}>
                            <td className="py-2.5 font-bold">{log.email}</td>
                            <td className="py-2.5 italic">"{log.msg}"</td>
                            <td className="py-2.5">
                              <span className="bg-brand-50 text-brand-700 px-2 py-0.5 rounded-lg text-[9px] font-bold">{log.intent}</span>
                            </td>
                            <td className="py-2.5 text-neutral-700">{log.time}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 19. ACTIVITY AUDIT LOGS (ADMIN ONLY) */}
            {currentPage === 'activity-logs' && (
              <div className="space-y-6 animate-fade-in text-xs max-w-3xl mx-auto">
                <div className="flex justify-between items-center">
                  <div>
                    <h1 className="text-xl font-bold text-neutral-900">Activity Logs</h1>
                    <p className="text-neutral-700">Chronological history of platform audits and user sessions.</p>
                  </div>
                  <button onClick={() => showToast("Exporting logs...", "info")} className="bg-[#E8A34A] text-white font-bold px-4 py-2 rounded-xl">Export CSV</button>
                </div>
                <div className="bg-white border rounded-2xl p-5 shadow-sm divide-y">
                  {[
                    { id: 1, action: 'User john@gmail.com logged in', date: 'Just now' },
                    { id: 2, action: 'User sarah@gmail.com created decision "Apartment Selection"', date: '15 mins ago' },
                    { id: 3, action: 'Admin configured Template: Laptop Purchase', date: '1 hour ago' },
                    { id: 4, action: 'System database backup generated successfully', date: '2 hours ago' }
                  ].map((log) => (
                    <div key={log.id} className="py-3.5 flex justify-between items-center">
                      <span className="font-semibold text-neutral-900">{log.action}</span>
                      <span className="text-[10px] text-neutral-700">{log.date}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 20. BACKUP & RESTORE MODULE (ADMIN ONLY) */}
            {currentPage === 'backup-restore' && (
              <div className="space-y-6 animate-fade-in text-xs max-w-3xl mx-auto">
                <div className="flex justify-between items-center border-b pb-4">
                  <div>
                    <h1 className="text-xl font-bold text-neutral-900">Backup & Restore</h1>
                    <p className="text-neutral-700">Create system snapshots and restore database state.</p>
                  </div>
                  <button 
                    onClick={triggerBackup}
                    className="bg-[#E8A34A] text-white font-bold px-4 py-2 rounded-xl shadow hover:bg-[#E8A34A]/90"
                  >
                    Create Backup
                  </button>
                </div>

                <div className="bg-white border rounded-2xl p-5 shadow-sm space-y-4">
                  <h3 className="text-sm font-bold text-neutral-950">Backup History</h3>
                  <div className="divide-y">
                    {adminBackups.map((b) => (
                      <div key={b.id} className="py-3.5 flex justify-between items-center">
                        <div>
                          <h4 className="font-bold text-neutral-950 text-xs">{b.file}</h4>
                          <p className="text-neutral-700 text-[10px] mt-0.5">{b.size} • {b.date}</p>
                        </div>
                        <div className="space-x-3">
                          <button onClick={() => showToast(`Restoring backup: ${b.file}`, "success")} className="text-brand-600 font-bold hover:underline">Restore</button>
                          <button onClick={() => deleteBackup(b.id)} className="text-rose-600 font-bold hover:underline">Delete</button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      )}

      {/* BOTTOM NAVIGATION BAR (Mobile viewport only) */}
      {user && (
        <div className="md:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-neutral-200 flex justify-around items-center py-2 z-40">
          <button 
            onClick={() => setCurrentPage('dashboard')} 
            className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${currentPage === 'dashboard' ? 'text-brand-500' : 'text-neutral-700'}`}
          >
            <LayoutDashboard className="w-5 h-5" />
            <span>Home</span>
          </button>
          <button 
            onClick={() => setCurrentPage('history')} 
            className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${currentPage === 'history' ? 'text-brand-500' : 'text-neutral-700'}`}
          >
            <History className="w-5 h-5" />
            <span>Decisions</span>
          </button>
          <button 
            onClick={startNewDecision} 
            className="flex flex-col items-center justify-center bg-brand-500 text-white w-10 h-10 rounded-full shadow-premium hover:bg-brand-600 transition-transform active:scale-95 -translate-y-2.5"
            title="Create New Decision"
          >
            <Plus className="w-6 h-6" />
          </button>
          <button 
            onClick={() => setCurrentPage('insights')} 
            className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${currentPage === 'insights' ? 'text-brand-500' : 'text-neutral-700'}`}
          >
            <BarChart3 className="w-5 h-5" />
            <span>Insights</span>
          </button>
          <button 
            onClick={() => setCurrentPage('profile')} 
            className={`flex flex-col items-center gap-0.5 text-[10px] font-semibold ${currentPage === 'profile' ? 'text-brand-500' : 'text-neutral-700'}`}
          >
            <User className="w-5 h-5" />
            <span>Me</span>
          </button>
        </div>
      )}
      
      {/* FLOATING AI CHATBOT BUTTON */}
      {user && (
        <>
          <button
            onClick={() => setChatOpen(!chatOpen)}
            className="fixed bottom-20 right-4 md:bottom-6 md:right-6 bg-[#767F9E] text-white w-12 h-12 rounded-full shadow-premium flex items-center justify-center hover:bg-[#767F9E]/90 transition-all hover:scale-105 active:scale-95 z-50 animate-fade-in"
            title="Ask AI Assistant"
            id="floating-ai-chatbot-btn"
          >
            <BrainCircuit className="w-6 h-6" />
          </button>
          
          {chatOpen && (
            <AIChatWindow 
              onClose={() => setChatOpen(false)} 
              activeDecisionId={selectedDecision?.id}
            />
          )}
        </>
      )}

      {/* MOBILE DRAWER OVERLAY */}
      {mobileMenuOpen && user && (
        <div className="md:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div 
            className="fixed inset-0 bg-neutral-900/60 backdrop-blur-sm transition-opacity"
            onClick={() => setMobileMenuOpen(false)}
          />
          
          {/* Drawer content */}
          <aside className="relative flex w-64 max-w-xs bg-[#767F9E] text-white/85 flex-col h-full shadow-2xl animate-fade-in z-50">
            <div className="p-4 border-b border-white/15 flex items-center justify-between">
              <div className="flex items-center gap-2 cursor-pointer" onClick={() => { setCurrentPage(user.role === 'admin' ? 'admin' : 'dashboard'); setMobileMenuOpen(false); }}>
                <div className="bg-white/20 text-white p-1.5 rounded-xl">
                  <BrainCircuit className="w-5 h-5" />
                </div>
                <span className="font-extrabold text-white tracking-tight text-base">Decision Assistant</span>
              </div>
              <button 
                onClick={() => setMobileMenuOpen(false)}
                className="text-white hover:text-white/80 p-1.5 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <nav className="flex-1 p-3 space-y-0.5 overflow-y-auto scrollbar-none text-xs">
              {user.role === 'admin' ? (
                <>
                  <button 
                    onClick={() => { setCurrentPage('admin'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'admin' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <LayoutDashboard className="w-4 h-4" /> Dashboard
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('users-manage'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'users-manage' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <User className="w-4 h-4" /> Users
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('decisions-manage'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'decisions-manage' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Compass className="w-4 h-4" /> Decisions
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('categories-manage'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'categories-manage' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Folder className="w-4 h-4" /> Categories
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('templates-manage'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'templates-manage' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <PlayCircle className="w-4 h-4" /> Templates
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('reports-manage'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'reports-manage' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <BarChart3 className="w-4 h-4" /> Reports
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('system-analytics'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'system-analytics' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <ShieldCheck className="w-4 h-4" /> Analytics
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('ai-logs'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'ai-logs' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Bot className="w-4 h-4" /> AI Logs
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('activity-logs'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'activity-logs' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <History className="w-4 h-4" /> Logs
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('notifications-admin'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'notifications-admin' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Bell className="w-4 h-4" /> Notifications
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('settings-admin'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'settings-admin' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Settings className="w-4 h-4" /> Settings
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('backup-restore'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'backup-restore' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <ShieldCheck className="w-4 h-4" /> Backup & Restore
                  </button>
                </>
              ) : (
                <>
                  <button 
                    onClick={() => { setCurrentPage('dashboard'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'dashboard' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <LayoutDashboard className="w-4 h-4" /> Dashboard
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('history'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'history' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <History className="w-4 h-4" /> My Decisions
                  </button>
                  <button 
                    onClick={() => { startNewDecision(); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'wizard' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Plus className="w-4 h-4" /> Create Decision
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('what-if'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'what-if' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <ArrowLeftRight className="w-4 h-4" /> What-If Analysis
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('reports'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'reports' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <BarChart3 className="w-4 h-4" /> Reports
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('insights'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'insights' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <BarChart3 className="w-4 h-4" /> Insights
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('saved-comparisons'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'saved-comparisons' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <ArrowLeftRight className="w-4 h-4" /> Saved Comparisons
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('notifications'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'notifications' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Bell className="w-4 h-4" /> Notifications
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('profile'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'profile' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <User className="w-4 h-4" /> Profile
                  </button>
                  <button 
                    onClick={() => { setCurrentPage('settings'); setMobileMenuOpen(false); }} 
                    className={`w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold transition-all ${currentPage === 'settings' ? 'bg-[#E8A34A] text-white shadow-sm' : 'hover:bg-white/10 hover:text-white'}`}
                  >
                    <Settings className="w-4 h-4" /> Settings
                  </button>
                </>
              )}
            </nav>

            <div className="p-4 border-t border-white/15">
              <button 
                onClick={() => { setUser(null); setCurrentPage('landing'); setMobileMenuOpen(false); }} 
                className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl font-bold hover:bg-white/10 hover:text-white text-left transition-all"
              >
                <LogOut className="w-4 h-4" /> Log Out
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* USER MODAL */}
      {userModalOpen && (
        <div className="fixed inset-0 bg-neutral-900/40 backdrop-blur-sm z-50 flex items-center justify-center animate-fade-in p-4 text-xs">
          <form onSubmit={saveUser} className="bg-white border rounded-2xl p-5 shadow-premium max-w-sm w-full space-y-4">
            <h3 className="text-sm font-extrabold text-neutral-900">{editingUser ? 'Edit User' : 'Add New User'}</h3>
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Name</label>
                <input type="text" value={userForm.name} onChange={e=>setUserForm({...userForm, name: e.target.value})} className="w-full px-3 py-1.5 border rounded-xl" required />
              </div>
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Email</label>
                <input type="email" value={userForm.email} onChange={e=>setUserForm({...userForm, email: e.target.value})} className="w-full px-3 py-1.5 border rounded-xl" required />
              </div>
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Role</label>
                <select value={userForm.role} onChange={e=>setUserForm({...userForm, role: e.target.value})} className="w-full px-3 py-1.5 border rounded-xl">
                  <option value="user">User</option>
                  <option value="admin">Admin</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={()=>{setUserModalOpen(false); setEditingUser(null);}} className="px-4 py-2 border rounded-xl font-bold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-[#E8A34A] text-white font-bold rounded-xl shadow">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* CATEGORY MODAL */}
      {categoryModalOpen && (
        <div className="fixed inset-0 bg-neutral-900/40 backdrop-blur-sm z-50 flex items-center justify-center animate-fade-in p-4 text-xs">
          <form onSubmit={saveCategory} className="bg-white border rounded-2xl p-5 shadow-premium max-w-sm w-full space-y-4">
            <h3 className="text-sm font-extrabold text-neutral-900">{editingCategory ? 'Edit Category' : 'Add Category'}</h3>
            <div>
              <label className="block font-bold text-neutral-700 mb-1">Category Name</label>
              <input type="text" value={categoryForm.name} onChange={e=>setCategoryForm({name: e.target.value})} className="w-full px-3 py-1.5 border rounded-xl" required />
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={()=>{setCategoryModalOpen(false); setEditingCategory(null);}} className="px-4 py-2 border rounded-xl font-bold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-[#E8A34A] text-white font-bold rounded-xl shadow">Save</button>
            </div>
          </form>
        </div>
      )}

      {/* TEMPLATE MODAL */}
      {templateModalOpen && (
        <div className="fixed inset-0 bg-neutral-900/40 backdrop-blur-sm z-50 flex items-center justify-center animate-fade-in p-4 text-xs">
          <form onSubmit={saveTemplate} className="bg-white border rounded-2xl p-5 shadow-premium max-w-sm w-full space-y-4">
            <h3 className="text-sm font-extrabold text-neutral-900">Create Template</h3>
            <div className="space-y-3">
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Template Name</label>
                <input type="text" value={templateForm.name} onChange={e=>setTemplateForm({...templateForm, name: e.target.value})} className="w-full px-3 py-1.5 border rounded-xl" required />
              </div>
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Category</label>
                <select value={templateForm.category} onChange={e=>setTemplateForm({...templateForm, category: e.target.value})} className="w-full px-3 py-1.5 border rounded-xl">
                  <option value="career">Career</option>
                  <option value="financial">Financial</option>
                  <option value="personal">Personal</option>
                  <option value="health">Health</option>
                  <option value="other">Other</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-neutral-700 mb-1">Description</label>
                <textarea value={templateForm.description} onChange={e=>setTemplateForm({...templateForm, description: e.target.value})} className="w-full px-3 py-1.5 border rounded-xl" required />
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={()=>setTemplateModalOpen(false)} className="px-4 py-2 border rounded-xl font-bold">Cancel</button>
              <button type="submit" className="px-4 py-2 bg-[#E8A34A] text-white font-bold rounded-xl shadow">Create</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
