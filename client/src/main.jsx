import React, { useEffect, useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Brain,
  ChartNoAxesCombined,
  Code2,
  Compass,
  Lightbulb,
  MessageSquareText,
  Play,
  Route,
  Search,
  Send,
  Sparkles,
  BookOpen,
  CheckCircle,
  RefreshCw,
  Trophy,
  AlertTriangle,
  HelpCircle,
  Plus,
  Trash2,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ArrowLeft,
  Award,
  Cpu,
  X,
  FileCode2,
  FlaskConical
} from 'lucide-react';
import './styles.css';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';

async function api(path, options) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...options
  });
  if (!response.ok) throw new Error(await response.text());
  return response.json();
}

function App() {
  const [scenarios, setScenarios] = useState([]);
  const [selected, setSelected] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [analytics, setAnalytics] = useState(null);
  const [roadmap, setRoadmap] = useState([]);
  const [filters, setFilters] = useState({ q: '', difficulty: '', concept: '' });
  
  // MCQ state
  const [selectedAnswers, setSelectedAnswers] = useState({}); // { [scenarioId-mcqIndex]: selectedOptionIndex }
  const [submittedAnswers, setSubmittedAnswers] = useState({}); // { [scenarioId-mcqIndex]: boolean }
  const [completedScenarios, setCompletedScenarios] = useState(new Set());
  
  // Stepper state
  const [currentStep, setCurrentStep] = useState(1); // 1: Story, 2: Concepts, 3: Quiz & Sandbox

  // Active view tab state: 'academy' or 'dashboard'
  const [activeTab, setActiveTab] = useState('academy');

  // Step 2 Concept Mini Quiz state
  const [miniQuizAnswers, setMiniQuizAnswers] = useState({}); // { [scenarioId]: selectedOptionIndex }
  const [miniQuizSubmitted, setMiniQuizSubmitted] = useState({}); // { [scenarioId]: boolean }
  
  // RPG Character state
  const [character, setCharacter] = useState(() => {
    const saved = localStorage.getItem('pybe_character');
    return saved ? JSON.parse(saved) : null;
  });
  const [showLevelUp, setShowLevelUp] = useState(false);
  const [xpNotification, setXpNotification] = useState(null);
  
  // Code editor state
  const [userCode, setUserCode] = useState('');
  const [consoleOutput, setConsoleOutput] = useState('');
  const [isRunning, setIsRunning] = useState(false);
  const [isSaved, setIsSaved] = useState(false);

  // Pyodide State
  const [pyodide, setPyodide] = useState(null);
  const [pyodideStatus, setPyodideStatus] = useState('idle'); // idle, loading, ready, error

  // Interactive SVG states
  // 1. Tortoise and Hare
  const [thTick, setThTick] = useState(0);
  const [thIsSimulating, setThIsSimulating] = useState(false);
  // 2. Monkey and Crocodile
  const [mcLocation, setMcLocation] = useState('Tree'); // Tree, Back of Crocodile
  const [mcRevealsTruth, setMcRevealsTruth] = useState(true);
  // 3. Golden Goose
  const [ggAlive, setGgAlive] = useState(true);
  const [ggEggs, setGgEggs] = useState([]);
  // 4. Crow and Pitcher
  const [cpPebbles, setCpPebbles] = useState([]);
  // 5. Dynamic Custom Story SVG animation state
  const [customSvgStep, setCustomSvgStep] = useState(0);
  const [customSvgPlaying, setCustomSvgPlaying] = useState(false);

  // Custom Story Generator & NLP Inspector State
  const [showCustomStoryPanel, setShowCustomStoryPanel] = useState(false);
  const [customTitle, setCustomTitle] = useState('');
  const [customStoryText, setCustomStoryText] = useState('');
  const [customTopic, setCustomTopic] = useState('Loops');
  const [isGeneratingQuiz, setIsGeneratingQuiz] = useState(false);
  const [customError, setCustomError] = useState('');

  const [showNlpInspector, setShowNlpInspector] = useState(false);
  const [nlpAnalysisCache, setNlpAnalysisCache] = useState({});
  const [isAnalyzingNlp, setIsAnalyzingNlp] = useState(false);
  const [nlpMetrics, setNlpMetrics] = useState(null);
  const [nlpError, setNlpError] = useState('');

  // Fetch initial data
  async function refresh() {
    const params = new URLSearchParams(Object.entries(filters).filter(([, value]) => value));
    const [scenarioData, sessionData, analyticsData, roadmapData] = await Promise.all([
      api(`/scenarios?${params}`),
      api('/sessions'),
      api('/analytics'),
      api('/roadmap')
    ]);

    setScenarios(scenarioData);
    setSessions(sessionData);
    setAnalytics(analyticsData);
    setRoadmap(roadmapData);

    // Identify completed scenarios from previous sessions
    const completedSet = new Set();
    sessionData.forEach((s) => {
      if (s.scenario?._id) {
        completedSet.add(s.scenario._id);
      }
    });
    setCompletedScenarios(completedSet);

    // Set first scenario if none active
    if (scenarioData.length > 0) {
      setSelected((curr) => {
        const found = curr ? scenarioData.find((s) => s._id === curr._id) : null;
        const next = found || scenarioData[0];
        return next;
      });
    }
  }

  useEffect(() => {
    refresh().catch(console.error);
  }, [filters.q, filters.difficulty, filters.concept]);

  // Load user code when scenario selection changes
  useEffect(() => {
    if (selected) {
      setUserCode(selected.codeSnippet || '');
      setConsoleOutput('Console cleared. Edit the code and click Run Code to execute.');
      setIsSaved(false);

      // Reset story SVGs states
      setThTick(0);
      setThIsSimulating(false);
      setMcLocation('Tree');
      setMcRevealsTruth(true);
      setGgAlive(true);
      setGgEggs([]);
      setCpPebbles([]);
      setCustomSvgStep(0);
      setCustomSvgPlaying(false);
      setCurrentStep(1);
      setActiveTab('academy');
    }
  }, [selected]);

  // Dynamic Custom Story SVG ticker
  useEffect(() => {
    let interval;
    if (customSvgPlaying) {
      interval = setInterval(() => {
        setCustomSvgStep((curr) => (curr >= 4 ? 0 : curr + 1));
      }, 1100);
    }
    return () => clearInterval(interval);
  }, [customSvgPlaying]);

  // Load NLP analysis & evaluation metrics when NLP Inspector opens
  useEffect(() => {
    if (!showNlpInspector) return;

    if (!nlpMetrics) {
      api('/nlp/metrics')
        .then((data) => setNlpMetrics(data))
        .catch((err) => setNlpError(err.message));
    }

    if (selected && selected.storyText) {
      if (selected.nlpAnalysis) {
        setNlpAnalysisCache((prev) => ({ ...prev, [selected._id]: selected.nlpAnalysis }));
        return;
      }
      if (!nlpAnalysisCache[selected._id]) {
        setIsAnalyzingNlp(true);
        setNlpError('');
        api('/nlp/analyze', {
          method: 'POST',
          body: JSON.stringify({ storyText: selected.storyText })
        })
          .then((res) => {
            setNlpAnalysisCache((prev) => ({ ...prev, [selected._id]: res.nlpAnalysis }));
          })
          .catch((err) => setNlpError(err.message))
          .finally(() => setIsAnalyzingNlp(false));
      }
    }
  }, [showNlpInspector, selected]);

  // Pyodide initialization
  useEffect(() => {
    async function loadPyodideRuntime() {
      if (window.loadPyodide) {
        setPyodideStatus('loading');
        try {
          const loadedPyodide = await window.loadPyodide({
            indexURL: 'https://cdn.jsdelivr.net/pyodide/v0.26.2/full/'
          });
          setPyodide(loadedPyodide);
          setPyodideStatus('ready');
        } catch (err) {
          console.error('Failed to load Pyodide:', err);
          setPyodideStatus('error');
        }
      } else {
        setPyodideStatus('error');
      }
    }
    loadPyodideRuntime();
  }, []);

  // Tortoise & Hare Animation ticker
  useEffect(() => {
    let interval;
    if (thIsSimulating) {
      interval = setInterval(() => {
        setThTick((curr) => {
          if (curr >= 10) {
            setThIsSimulating(false);
            return 10;
          }
          return curr + 1;
        });
      }, 800);
    }
    return () => clearInterval(interval);
  }, [thIsSimulating]);

  // Handle MCQ selection
  function handleMcqSelect(mcqIndex, optionIndex) {
    const key = `${selected?._id}-${mcqIndex}`;
    setSelectedAnswers({ ...selectedAnswers, [key]: optionIndex });
    setSubmittedAnswers({ ...submittedAnswers, [key]: true });
  }

  // Check if all MCQs in the current scenario are solved correctly
  const isMcqCompleted = useMemo(() => {
    if (!selected || !selected.mcqList) return false;
    return selected.mcqList.every((mcq, idx) => {
      const key = `${selected._id}-${idx}`;
      return selectedAnswers[key] === mcq.correctIndex;
    });
  }, [selected, selectedAnswers]);

  // Trigger XP for main MCQ completion
  useEffect(() => {
    if (isMcqCompleted && selected) {
      const key = `mcq-xp-${selected._id}`;
      const alreadyAwarded = localStorage.getItem(key);
      if (!alreadyAwarded) {
        gainXp(100);
        localStorage.setItem(key, 'true');
      }
    }
  }, [isMcqCompleted, selected]);

  function gainXp(amount) {
    if (!character) return;
    setXpNotification(`+${amount} XP`);
    const timer = setTimeout(() => setXpNotification(null), 2500);

    const newXp = character.xp + amount;
    const xpNeeded = character.level * 200;
    if (newXp >= xpNeeded) {
      const excessXp = newXp - xpNeeded;
      const newLevel = character.level + 1;
      const updatedChar = { ...character, level: newLevel, xp: excessXp };
      setCharacter(updatedChar);
      localStorage.setItem('pybe_character', JSON.stringify(updatedChar));
      setShowLevelUp(true);
      setTimeout(() => setShowLevelUp(false), 4000);
    } else {
      const updatedChar = { ...character, xp: newXp };
      setCharacter(updatedChar);
      localStorage.setItem('pybe_character', JSON.stringify(updatedChar));
    }
  }

  function getCompanionSpeech() {
    if (!selected || !character) return '';
    const name = character.name;

    if (selected.title.includes('Hare')) {
      if (currentStep === 1) {
        return `Welcome, ${name}! Let's watch this race. In loop terms, steady tortoise ticks will beat swift hare naps!`;
      }
      if (currentStep === 2) {
        return `Observe the metaphor, Syntax Sorcerer! The Tortoise position incrementing is just like a loop variable counter.`;
      }
      return `Ready to race? Test your loops in the quiz, then run the Python sandbox simulation to finish the quest!`;
    }
    if (selected.title.includes('Monkey')) {
      if (currentStep === 1) {
        return `Greetings, ${name}! A clever monkey faces a greedy beast mid-river. Let's watch this safety simulation.`;
      }
      if (currentStep === 2) {
        return `A simple boolean logic: IF location is 'Tree', safety is True. ELSE, safety is False. Clean logic branches!`;
      }
      return `Uncover the Crocodile's greed! Answer the abstraction questions and run the conditional sandbox logic.`;
    }
    if (selected.title.includes('Goose')) {
      if (currentStep === 1) {
        return `A magical goose lays golden eggs, ${name}. But greedy farmer state mutation threatens the resource. Let's watch.`;
      }
      if (currentStep === 2) {
        return `Encapsulating the egg-laying action into def lay_golden_egg() lets us reuse code easily. Classic functions!`;
      }
      return `Be careful not to kill the goose! Solve the abstraction questions and compile the Python code to win!`;
    }
    if (selected.title.includes('Pitcher')) {
      if (currentStep === 1) {
        return `Thirsty crow ahead, ${name}! He drops pebbles to raise the water level. Let's see it in action.`;
      }
      if (currentStep === 2) {
        return `Each pebble dropped is pebbles.append('pebble'). The pitcher is list mutation at its finest!`;
      }
      return `Let's measure the pitcher length using len(pebbles). Complete the lists quiz and execute the sandbox!`;
    }
    if (selected.isCustom) {
      const charName = selected.nlpAnalysis?.characters?.[0]?.name || 'our hero';
      const topicLabel = selected.topic || selected.concepts?.[0] || 'Python';
      if (currentStep === 1) {
        return `Welcome, ${name}! Our spaCy NLP pipeline extracted ${charName} from your custom story. Watch the story stage animate!`;
      }
      if (currentStep === 2) {
        return `Check out how ${charName}'s actions map directly to ${topicLabel} constructs validated by Python's ast.parse()!`;
      }
      return `Tackle the generated MCQ, fill-in-the-blank, and output prediction questions, then run the AST-verified Python code!`;
    }
    return '';
  }

  // Run python code
  async function runPythonCode() {
    if (!userCode.trim()) return;
    setIsRunning(true);
    setConsoleOutput('Running Python code...\n');

    try {
      if (pyodide) {
        // Redirect stdout in python to extract output
        let output = '';
        pyodide.setStdout({
          batched: (text) => {
            output += text + '\n';
          }
        });
        pyodide.setStderr({
          batched: (text) => {
            output += text + '\n';
          }
        });

        await pyodide.runPythonAsync(userCode);
        setConsoleOutput(output || 'Code executed successfully with no printed output.');
      } else {
        // Fallback simulated execution if offline/no Pyodide loaded
        setConsoleOutput((curr) => curr + '[Offline Sandbox Execution Fallback]\n');
        setTimeout(() => {
          let mockOutput = '';
          if (selected.title.includes('Hare')) {
            mockOutput = `Race starts!\nTick 1 -> Tortoise Position: 1, Hare Position: 3\nTick 2 -> Tortoise Position: 2, Hare Position: 6\nTick 3: Hare falls asleep!\nTick 3 -> Tortoise Position: 3, Hare Position: 6\nTick 4 -> Tortoise Position: 4, Hare Position: 6\nTick 5 -> Tortoise Position: 5, Hare Position: 6\nTick 6 -> Tortoise Position: 6, Hare Position: 6\nTick 7 -> Tortoise Position: 7, Hare Position: 6\nTick 8 -> Tortoise Position: 8, Hare Position: 6\nTick 9 -> Tortoise Position: 9, Hare Position: 6\nTick 10 -> Tortoise Position: 10, Hare Position: 6\nTortoise crosses the finish line!\nTortoise wins!`;
          } else if (selected.title.includes('Crocodile')) {
            mockOutput = `Monkey is currently at: ${mcLocation}\n`;
            if (mcLocation === 'Tree') {
              mockOutput += 'Monkey is safe high up on the branches!\nSafety Status: Safe = True';
            } else {
              mockOutput += 'Monkey is in danger in the middle of the river!\n';
              if (mcRevealsTruth) {
                mockOutput += 'Monkey: \'Oh! I left my heart on the tree! Let\'s go back and get it.\'\nCrocodile swims back. Monkey jumps onto the tree.\nSafety Status: Safe = True';
              } else {
                mockOutput += 'Crocodile takes the monkey away.\nSafety Status: Safe = False';
              }
            }
          } else if (selected.title.includes('Goose')) {
            mockOutput = `Day 1: Goose laid 1 golden egg. Total: 1\n`;
            if (ggAlive) {
              mockOutput += `Day 2: Goose laid 1 golden egg. Total: 2`;
            } else {
              mockOutput += `Farmer: 'Let me get all the gold at once!' -> Kills the Goose.\nError: The goose is dead. No eggs can be laid.\nDay 2: Goose laid 0 golden eggs. Total: 1`;
            }
          } else if (selected.title.includes('Pitcher')) {
            mockOutput = `Initial water level: 2.0 cm\nGoal level to reach: 5.0 cm\n`;
            let level = 2.0;
            let pebbles = cpPebbles.length > 0 ? cpPebbles.length : 6;
            for (let i = 1; i <= pebbles; i++) {
              level += 0.5;
              mockOutput += `Dropped pebble ${i}: Water level rises to ${level.toFixed(1)} cm\n`;
              if (level >= 5.0) break;
            }
            if (level >= 5.0) {
              mockOutput += `Success! The crow can now drink.\nTotal pebbles dropped: ${pebbles}`;
            } else {
              mockOutput += `Water level is still too low: ${level.toFixed(1)} cm. Add more pebbles!`;
            }
          } else {
            mockOutput = `[AST-Verified Simulation for "${selected.title}"]\n${selected.sampleReasoning || 'Executed custom story script cleanly.'}`;
          }
          setConsoleOutput(mockOutput);
        }, 600);
      }
    } catch (error) {
      setConsoleOutput((curr) => curr + `Error: ${error.message}`);
    } finally {
      setIsRunning(false);
      setIsSaved(true); // Flag that code was executed at least once
      if (selected) {
        const key = `run-xp-${selected._id}`;
        const alreadyAwarded = localStorage.getItem(key);
        if (!alreadyAwarded) {
          gainXp(100);
          localStorage.setItem(key, 'true');
        }
      }
    }
  }

  // Save the completion of the story session to the server
  async function submitStoryProgression() {
    if (!selected) return;
    try {
      const mcqScore = selected.mcqList ? Math.round((selected.mcqList.filter((_, idx) => {
        const key = `${selected._id}-${idx}`;
        return selectedAnswers[key] === selected.mcqList[idx].correctIndex;
      }).length / selected.mcqList.length) * 100) : 100;

      await api('/sessions', {
        method: 'POST',
        body: JSON.stringify({
          scenarioId: selected._id,
          mcqCompleted: isMcqCompleted,
          codeRun: isSaved,
          mcqScore,
          userCode,
          reasoning: `Learned ${selected.concepts.join(' and ')} by completing the folklore study of "${selected.title}".`,
          reflection: `Successfully mapped the folklore elements of "${selected.title}" to Python logic.`
        })
      });

      // Update local set and refresh analytics
      const updatedSet = new Set(completedScenarios);
      updatedSet.add(selected._id);
      setCompletedScenarios(updatedSet);
      
      await refresh();
      alert(`🎉 Story completed! Progress saved for ${selected.title}.`);
    } catch (err) {
      console.error(err);
      alert('Failed to save progress. Running offline mode.');
    }
  }

  async function handleGenerateCustomQuiz(event) {
    event.preventDefault();
    if (!customStoryText.trim()) {
      setCustomError('Please enter or paste a short story first.');
      return;
    }
    setIsGeneratingQuiz(true);
    setCustomError('');
    try {
      const data = await api('/nlp/generate', {
        method: 'POST',
        body: JSON.stringify({
          title: customTitle.trim(),
          storyText: customStoryText.trim(),
          topic: customTopic
        })
      });
      const created = data.scenario;
      setNlpAnalysisCache((prev) => ({
        ...prev,
        [created._id]: data.nlpAnalysis
      }));
      setScenarios((prev) => [created, ...prev.filter((s) => s._id !== created._id)]);
      setSelected(created);
      setCurrentStep(1);
      setActiveTab('academy');
      setShowCustomStoryPanel(false);
      gainXp(50);
    } catch (err) {
      setCustomError(err.message || 'Failed to generate NLP quiz.');
    } finally {
      setIsGeneratingQuiz(false);
    }
  }

  // Render SVG Illustrations for Folklore Stories
  function renderFolkloreSVG() {
    if (!selected) return null;

    if (selected.title.includes('Hare')) {
      // Hare & Tortoise SVG
      const tPos = 50 + thTick * 32; // starts at 50, ends at 370
      const hPos = thTick < 3 ? 50 + thTick * 80 : 210; // runs to 210, then sleeps
      
      return (
        <div className="svg-container">
          <div className="svg-header">
            <span>Live Race Simulation (Tick: {thTick}/10)</span>
            <div className="svg-controls">
              <button 
                onClick={() => { setThTick(0); setThIsSimulating(false); }}
                className="btn-tiny"
              >
                Reset
              </button>
              <button 
                onClick={() => setThIsSimulating(!thIsSimulating)} 
                className={`btn-tiny primary ${thIsSimulating ? 'active' : ''}`}
              >
                {thIsSimulating ? 'Pause' : 'Start Simulation'}
              </button>
            </div>
          </div>
          <svg viewBox="0 0 450 180" className="storybook-svg">
            <defs>
              <linearGradient id="grassGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#2e6f40" />
                <stop offset="100%" stopColor="#1e4d2b" />
              </linearGradient>
              <linearGradient id="skyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#a3d9ff" />
                <stop offset="100%" stopColor="#e0f2ff" />
              </linearGradient>
            </defs>
            {/* Sky */}
            <rect width="450" height="90" fill="url(#skyGrad)" />
            {/* Ground */}
            <rect y="90" width="450" height="90" fill="url(#grassGrad)" />
            
            {/* Shady Tree */}
            <g transform="translate(210, 45)">
              <rect x="-8" y="10" width="16" height="40" fill="#5c4033" />
              <circle cx="0" cy="-10" r="30" fill="#1b5e20" opacity="0.9" />
              <circle cx="-15" cy="5" r="22" fill="#2e7d32" opacity="0.9" />
              <circle cx="15" cy="5" r="22" fill="#2e7d32" opacity="0.9" />
              {/* Sleeping label if hare is here and sleep tick reached */}
              {thTick >= 3 && (
                <text x="15" y="-30" fill="#fff" fontSize="11" fontWeight="bold" fontFamily="monospace">Zzz...</text>
              )}
            </g>

            {/* Track lines */}
            <line x1="30" y1="125" x2="420" y2="125" stroke="#f1c40f" strokeWidth="2" strokeDasharray="5,5" />
            <line x1="30" y1="155" x2="420" y2="155" stroke="#f1c40f" strokeWidth="2" strokeDasharray="5,5" />
            
            {/* Finish flag */}
            <g transform="translate(400, 85)">
              <line x1="0" y1="0" x2="0" y2="70" stroke="#fff" strokeWidth="3" />
              <rect x="0" y="5" width="20" height="15" fill="#e74c3c" />
              <rect x="0" y="5" width="10" height="7.5" fill="#fff" />
              <rect x="10" y="12.5" width="10" height="7.5" fill="#fff" />
            </g>

            {/* Hare Track Label */}
            <text x="35" y="115" fill="#b9c7bf" fontSize="10" fontFamily="sans-serif">
              {currentStep === 1 ? "Hare's Path (nap area ahead)" : "HARE TRACK (Loop pauses on sleep)"}
            </text>
            {/* Tortoise Track Label */}
            <text x="35" y="173" fill="#b9c7bf" fontSize="10" fontFamily="sans-serif">
              {currentStep === 1 ? "Tortoise's Path (steady crawling)" : "TORTOISE TRACK (Loop ticks steadily)"}
            </text>

            {/* The Hare */}
            <g transform={`translate(${hPos}, 125)`}>
              <ellipse cx="0" cy="0" rx="12" ry="7" fill={thTick >= 3 ? '#95a5a6' : '#ecf0f1'} />
              <circle cx="8" cy="-5" r="6" fill={thTick >= 3 ? '#95a5a6' : '#ecf0f1'} />
              {/* Ears */}
              <ellipse cx="6" cy="-12" rx="2" ry="6" fill={thTick >= 3 ? '#7f8c8d' : '#ffc0cb'} transform="rotate(-15)" />
              <ellipse cx="9" cy="-12" rx="2" ry="6" fill={thTick >= 3 ? '#7f8c8d' : '#ffc0cb'} transform="rotate(-5)" />
              {/* Eye */}
              <circle cx="9" cy="-6" r="1" fill="#000" />
              {/* Speed lines */}
              {thIsSimulating && thTick < 3 && (
                <path d="M-22 -3 L-16 -3 M-25 1 L-18 1 M-21 5 L-15 5" stroke="#fff" strokeWidth="1.5" />
              )}
            </g>

            {/* The Tortoise */}
            <g transform={`translate(${tPos}, 150)`}>
              <ellipse cx="0" cy="0" rx="14" ry="9" fill="#27ae60" stroke="#1e8449" strokeWidth="1.5" />
              <ellipse cx="-4" cy="-2" rx="8" ry="6" fill="#229954" opacity="0.6" />
              <circle cx="14" cy="2" r="4.5" fill="#85c1e9" />
              <circle cx="16" cy="1" r="0.8" fill="#000" />
              {/* Feet */}
              <rect x="-10" y="7" width="4" height="4" fill="#85c1e9" rx="1" />
              <rect x="4" y="7" width="4" height="4" fill="#85c1e9" rx="1" />
            </g>
          </svg>
        </div>
      );
    }

    if (selected.title.includes('Monkey')) {
      // Monkey & Crocodile SVG
      return (
        <div className="svg-container">
          <div className="svg-header">
            <span>State Interactive Sandbox</span>
            <div className="svg-controls">
              <button 
                onClick={() => setMcLocation(mcLocation === 'Tree' ? 'Back of Crocodile' : 'Tree')} 
                className="btn-tiny primary"
              >
                Toggle Location: {mcLocation}
              </button>
              <button 
                onClick={() => setMcRevealsTruth(!mcRevealsTruth)}
                className={`btn-tiny ${mcRevealsTruth ? 'active' : ''}`}
              >
                Crocodile Intent: {mcRevealsTruth ? 'Truth Revealed' : 'Hidden Greed'}
              </button>
            </div>
          </div>
          <svg viewBox="0 0 450 180" className="storybook-svg">
            <defs>
              <linearGradient id="riverGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#1a75ff" />
                <stop offset="100%" stopColor="#0044cc" />
              </linearGradient>
            </defs>
            {/* Sky */}
            <rect width="450" height="80" fill="#a9d6e5" />
            {/* Water */}
            <rect y="80" width="450" height="100" fill="url(#riverGrad)" />

            {/* Waves */}
            <path d="M 0 85 Q 30 75 60 85 T 120 85 T 180 85 T 240 85 T 300 85 T 360 85 T 420 85 T 480 85" fill="none" stroke="#4fc3f7" strokeWidth="2" opacity="0.5" />
            
            {/* Rose Apple Tree */}
            <g transform="translate(60, 90)">
              <rect x="-15" y="-40" width="30" height="50" fill="#8d6e63" />
              <ellipse cx="0" cy="-60" rx="55" ry="40" fill="#2e7d32" />
              <ellipse cx="-25" cy="-50" rx="35" ry="30" fill="#388e3c" />
              <ellipse cx="25" cy="-50" rx="35" ry="30" fill="#388e3c" />
              {/* Sweet Red Apples */}
              <circle cx="-20" cy="-65" r="4.5" fill="#e53935" />
              <circle cx="10" cy="-75" r="4.5" fill="#e53935" />
              <circle cx="25" cy="-50" r="4.5" fill="#e53935" />
              <circle cx="-5" cy="-45" r="4.5" fill="#e53935" />
            </g>

            {/* Safe zone label */}
            <rect x="5" y="5" width="110" height="20" fill="rgba(46,125,50,0.85)" rx="4" />
            <text x="12" y="18" fill="#fff" fontSize="10" fontWeight="bold" fontFamily="sans-serif">
              {currentStep === 1 ? "Monkey is in the Apple Tree (Safe)" : 'IF monkey_location == "Tree"'}
            </text>

            {/* Danger zone label */}
            <rect x="290" y="5" width="150" height="20" fill="rgba(198,40,40,0.85)" rx="4" />
            <text x="297" y="18" fill="#fff" fontSize="10" fontWeight="bold" fontFamily="sans-serif">
              {currentStep === 1 ? "Monkey is on Crocodile's Back (In Danger)" : "ELSE (Back of Crocodile)"}
            </text>

            {/* Crocodile */}
            {/* Swimming around in the river */}
            <g transform={`translate(${mcLocation === 'Tree' ? 300 : 220}, 115)`}>
              <path d="M-40 -5 C-15 -25 15 -20 30 -5 C45 0 50 15 30 15 C10 15 -15 20 -40 -5 Z" fill="#2d6a4f" stroke="#1b4332" strokeWidth="1.5" />
              {/* Snout */}
              <rect x="20" y="-8" width="25" height="10" fill="#2d6a4f" rx="3" />
              {/* Eye */}
              <circle cx="22" cy="-5" r="2" fill="#ffeb3b" />
              <circle cx="22" cy="-5" r="0.8" fill="#000" />
              {/* Tail */}
              <path d="M-40 -5 Q-65 -15 -80 -5 Q-65 5 -40 -5" fill="#1b4332" />
              
              {/* Speeches */}
              {!mcRevealsTruth && mcLocation === 'Back of Crocodile' && (
                <g transform="translate(10, -45)">
                  <rect x="-40" y="-12" width="105" height="20" fill="#fff" rx="4" stroke="#e74c3c" />
                  <text x="-35" y="1" fill="#c0392b" fontSize="9" fontWeight="bold">I want your heart!</text>
                </g>
              )}

              {/* Monkey riding on Crocodile's Back */}
              {mcLocation === 'Back of Crocodile' && (
                <g transform="translate(-10, -22)">
                  <circle cx="0" cy="-10" r="10" fill="#8d6e63" />
                  <ellipse cx="0" cy="0" rx="11" ry="8" fill="#8d6e63" />
                  {/* Face */}
                  <circle cx="4" cy="-10" r="7" fill="#d7ccc8" />
                  <circle cx="6" cy="-10" r="1" fill="#000" />
                  {/* Tail */}
                  <path d="M-10 4 Q-22 5 -18 -8" fill="none" stroke="#8d6e63" strokeWidth="2.5" />
                  {/* Label */}
                  <text x="-12" y="-23" fill="#fff" fontSize="9" fontWeight="bold" stroke="#000" strokeWidth="0.5">Monkey</text>
                </g>
              )}
            </g>

            {/* Monkey sitting on Tree */}
            {mcLocation === 'Tree' && (
              <g transform="translate(60, 45)">
                <circle cx="0" cy="-10" r="9" fill="#8d6e63" />
                <ellipse cx="0" cy="0" rx="10" ry="7" fill="#8d6e63" />
                <circle cx="-4" cy="-10" r="6" fill="#d7ccc8" />
                <circle cx="-5" cy="-10" r="0.8" fill="#000" />
                <path d="M10 3 Q20 -5 18 -18" fill="none" stroke="#8d6e63" strokeWidth="2" />
                <text x="-18" y="-20" fill="#fff" fontSize="9" fontWeight="bold" stroke="#000" strokeWidth="0.5">Monkey (Safe)</text>
              </g>
            )}
          </svg>
        </div>
      );
    }

    if (selected.title.includes('Goose')) {
      // Golden Goose SVG
      return (
        <div className="svg-container">
          <div className="svg-header">
            <span>State Mutation Sandbox</span>
            <div className="svg-controls">
              <button 
                onClick={() => {
                  if (ggAlive) {
                    setGgEggs([...ggEggs, { id: Date.now() }]);
                  } else {
                    alert('Error: The goose is dead. No eggs can be laid!');
                  }
                }} 
                className="btn-tiny primary"
              >
                Call lay_golden_egg()
              </button>
              <button 
                onClick={() => {
                  setGgAlive(!ggAlive);
                  if (ggAlive) setGgEggs([]); // Clear eggs on death
                }}
                className={`btn-tiny ${ggAlive ? 'btn-danger' : 'btn-success'}`}
              >
                {ggAlive ? 'Kill Goose (goose_alive = False)' : 'Revive Goose'}
              </button>
            </div>
          </div>
          <svg viewBox="0 0 450 180" className="storybook-svg">
            <rect width="450" height="180" fill="#1e2d27" />

            {/* Barnyard Nest */}
            <g transform="translate(225, 140)">
              <ellipse cx="0" cy="0" rx="60" ry="20" fill="#8e805a" stroke="#685d3f" strokeWidth="2" />
              <path d="M-50 -5 C-30 -12 30 -12 50 -5 C30 5 -30 5 -50 -5 Z" fill="#b19f72" />
              
              {/* Golden Eggs inside the nest */}
              {ggEggs.map((egg, index) => {
                const xOffset = -35 + (index % 6) * 14;
                const yOffset = -5 - Math.floor(index / 6) * 8;
                return (
                  <ellipse 
                    key={egg.id} 
                    cx={xOffset} 
                    cy={yOffset} 
                    rx="6" 
                    ry="8" 
                    fill="#f1c40f" 
                    stroke="#d4af37" 
                    strokeWidth="1" 
                    transform="rotate(25)"
                  />
                );
              })}
            </g>

            {/* The Goose */}
            <g transform="translate(225, 90)">
              <ellipse cx="0" cy="0" rx="30" ry="20" fill={ggAlive ? '#fbf8eb' : '#7f8c8d'} stroke={ggAlive ? '#f3e5ab' : '#555'} strokeWidth="2" />
              {/* Neck & Head */}
              {ggAlive ? (
                <path d="M22 -5 C35 -15 35 -35 25 -40 C20 -43 15 -35 15 -25 Z" fill="#fbf8eb" />
              ) : (
                <path d="M22 5 C30 15 45 10 40 18 C35 20 25 15 22 5 Z" fill="#7f8c8d" /> // fallen neck
              )}
              {ggAlive && <circle cx="26" cy="-35" r="2.5" fill="#f39c12" />} {/* Beak */}
              {ggAlive && <circle cx="22" cy="-35" r="1.5" fill="#000" />} {/* Eye */}
              
              {/* Golden Feathers Accent */}
              {ggAlive && (
                <ellipse cx="-10" cy="-2" rx="14" ry="8" fill="#f1c40f" opacity="0.75" />
              )}
              
              {/* Text label */}
              <text x="-40" y="-45" fill={ggAlive ? '#d4af37' : '#95a5a6'} fontSize="11" fontWeight="bold" fontFamily="sans-serif">
                {currentStep === 1 ? `Goose Status: ${ggAlive ? 'Alive & Healthy' : 'Fallen/Dead'}` : `goose_alive = ${ggAlive ? 'True' : 'False'}`}
              </text>
              <text x="-40" y="-30" fill="#fff" fontSize="10" fontFamily="sans-serif">
                {currentStep === 1 ? `Total Eggs Laid: ${ggEggs.length}` : `Golden Eggs Laid: ${ggEggs.length}`}
              </text>
            </g>
          </svg>
        </div>
      );
    }

    if (selected.title.includes('Pitcher')) {
      // Crow and Pitcher SVG
      const pCount = cpPebbles.length;
      // water rises from 135 (empty) up to 90 (drinkable)
      // each pebble raises level by 8 pixels
      const waterHeight = Math.min(30 + pCount * 7, 75);
      const waterY = 150 - waterHeight;
      const reached = waterHeight >= 65;

      return (
        <div className="svg-container">
          <div className="svg-header">
            <span>List Mutation Sandbox (`pebbles.append(1)`)</span>
            <div className="svg-controls">
              <button 
                onClick={() => setCpPebbles([...cpPebbles, { id: Date.now() }])} 
                className="btn-tiny primary"
              >
                Drop Pebble (`pebbles.append(1)`)
              </button>
              <button 
                onClick={() => setCpPebbles([])} 
                className="btn-tiny"
              >
                Empty Pitcher
              </button>
            </div>
          </div>
          <svg viewBox="0 0 450 180" className="storybook-svg">
            <rect width="450" height="180" fill="#18201a" />
            
            {/* Ground line */}
            <line x1="0" y1="150" x2="450" y2="150" stroke="#8d6e63" strokeWidth="4" />

            {/* Pitcher */}
            <g transform="translate(220, 0)">
              {/* Pitcher Water */}
              <rect x="-30" y={waterY} width="60" height={waterHeight} fill="#3498db" opacity="0.8" rx="4" />
              
              {/* Pebbles stack at the bottom inside */}
              {cpPebbles.map((pebble, index) => {
                const xOffset = -22 + (index % 5) * 11;
                const yOffset = 145 - Math.floor(index / 5) * 8;
                return (
                  <circle key={pebble.id} cx={xOffset} cy={yOffset} r="4.5" fill="#7f8c8d" stroke="#555" />
                );
              })}

              {/* Pitcher Glass Outline */}
              <path d="M-15 45 L-15 70 L-35 85 L-35 145 A 5 5 0 0 0 -30 150 L30 150 A 5 5 0 0 0 35 145 L35 85 L15 70 L15 45 Z" fill="none" stroke="#fff" strokeWidth="3" />
              <line x1="-20" y1="45" x2="20" y2="45" stroke="#fff" strokeWidth="3" /> {/* rim */}
              
              {/* Water level lines */}
              <line x1="-35" y1="90" x2="35" y2="90" stroke="#e74c3c" strokeWidth="1" strokeDasharray="3,3" />
              <text x="42" y="93" fill="#e74c3c" fontSize="8" fontFamily="sans-serif">
                {currentStep === 1 ? "Drink Level (Required Pebbles: 5)" : "Drink Level (len >= 5)"}
              </text>
            </g>

            {/* The Crow */}
            <g transform={`translate(${reached ? 175 : 120}, ${reached ? 32 : 55})`}>
              <ellipse cx="0" cy="0" rx="20" ry="12" fill="#2c3e50" />
              <circle cx="15" cy="-8" r="8" fill="#2c3e50" />
              {/* Beak */}
              {reached ? (
                <polygon points="21,-8 32,-3 21,0" fill="#f1c40f" /> // bent down to drink
              ) : (
                <polygon points="21,-10 32,-8 21,-5" fill="#f1c40f" />
              )}
              <circle cx="13" cy="-10" r="1.2" fill="#fff" />
              {/* Wing */}
              <ellipse cx="-5" cy="0" rx="11" ry="6" fill="#1a252f" />
              {/* Tail */}
              <polygon points="-18,-5 -30,-8 -20,5" fill="#2c3e50" />

              {reached && (
                <text x="-25" y="-22" fill="#2ecc71" fontSize="10" fontWeight="bold" fontFamily="sans-serif">
                  *SLURP* Success!
                </text>
              )}
            </g>

            {/* Variable Status display */}
            <text x="20" y="30" fill="#7f8c8d" fontSize="11" fontFamily="sans-serif">
              {currentStep === 1 ? `Pebbles inside Pitcher: ${cpPebbles.length}` : `pebbles = ${JSON.stringify(cpPebbles.map((_, i) => i + 1))}`}
            </text>
            <text x="20" y="48" fill="#7f8c8d" fontSize="11" fontFamily="sans-serif">
              {currentStep === 1 ? `Total Pebbles Dropped: ${cpPebbles.length}` : `len(pebbles) = ${cpPebbles.length}`}
            </text>
            <text x="20" y="66" fill="#7f8c8d" fontSize="11" fontFamily="sans-serif">
              {currentStep === 1 ? `Pitcher Water Depth: ${(2.0 + cpPebbles.length * 0.5).toFixed(1)} cm` : `water_level = ${(2.0 + cpPebbles.length * 0.5).toFixed(1)} cm`}
            </text>
          </svg>
        </div>
      );
    }

    // Dynamic animated SVG stage for custom NLP-generated stories
    const analysis = selected.nlpAnalysis || nlpAnalysisCache[selected._id];
    const primaryChar = analysis?.characters?.[0]?.name || 'Hero';
    const secondaryChar = analysis?.characters?.[1]?.name || 'Companion';
    const keyObj = analysis?.objects?.[0]?.name || 'Goal';
    const triplets = analysis?.triplets || [];
    const activeTriplet = triplets.length > 0 ? triplets[customSvgStep % triplets.length] : null;
    const actorX = 70 + customSvgStep * 68;

    return (
      <div className="svg-container">
        <div className="svg-header">
          <span>Dynamic NLP Story Stage (Step {customSvgStep + 1}/5)</span>
          <div className="svg-controls">
            <button
              onClick={() => { setCustomSvgStep(0); setCustomSvgPlaying(false); }}
              className="btn-tiny"
            >
              Reset
            </button>
            <button
              onClick={() => setCustomSvgPlaying(!customSvgPlaying)}
              className={`btn-tiny primary ${customSvgPlaying ? 'active' : ''}`}
            >
              {customSvgPlaying ? 'Pause' : 'Animate Story'}
            </button>
          </div>
        </div>
        <svg viewBox="0 0 450 180" className="storybook-svg">
          <defs>
            <linearGradient id="nlpSkyGrad" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#122c1f" />
              <stop offset="100%" stopColor="#1e4d33" />
            </linearGradient>
          </defs>
          <rect width="450" height="180" fill="url(#nlpSkyGrad)" />
          <rect y="132" width="450" height="48" fill="#0d1e15" />
          <line x1="30" y1="132" x2="420" y2="132" stroke="#d4af37" strokeWidth="2" strokeDasharray="6,4" />

          {/* Topic badge */}
          <rect x="14" y="12" width="168" height="22" rx="6" fill="rgba(212,175,55,0.18)" stroke="#d4af37" />
          <text x="22" y="27" fill="#d4af37" fontSize="10" fontWeight="bold" fontFamily="monospace">
            TOPIC: {selected.topic || selected.concepts?.[0] || 'Python'}
          </text>

          {/* Active SVO Triplet Callout */}
          <rect x="14" y="42" width="422" height="24" rx="6" fill="rgba(255,255,255,0.07)" />
          <text x="24" y="58" fill="#a9fbc6" fontSize="10.5" fontFamily="monospace">
            {activeTriplet
              ? `SVO: ${activeTriplet.subject} -> ${activeTriplet.verb}() -> ${activeTriplet.object}`
              : `Actor: ${primaryChar} | Object: ${keyObj}`}
          </text>

          {/* Primary Character Sprite */}
          <g transform={`translate(${actorX}, 116)`}>
            <circle cx="0" cy="-16" r="14" fill="#d4af37" stroke="#fafdf7" strokeWidth="2" />
            <text x="0" y="-12" textAnchor="middle" fill="#0d1e15" fontSize="11" fontWeight="bold">
              {primaryChar.slice(0, 2).toUpperCase()}
            </text>
            <text x="0" y="28" textAnchor="middle" fill="#fafdf7" fontSize="10" fontWeight="bold">
              {primaryChar}
            </text>
          </g>

          {/* Target Object Node */}
          <g transform="translate(382, 114)">
            <rect x="-24" y="-22" width="48" height="28" rx="8" fill="#27ae60" stroke="#a9fbc6" strokeWidth="1.5" />
            <text x="0" y="-4" textAnchor="middle" fill="#fff" fontSize="9.5" fontWeight="bold">
              {keyObj.slice(0, 8)}
            </text>
            <text x="0" y="30" textAnchor="middle" fill="#8da699" fontSize="9">
              {secondaryChar !== 'Companion' ? secondaryChar : 'Target'}
            </text>
          </g>
        </svg>
      </div>
    );
  }

  if (!character) {
    return (
      <div className="character-creation-screen animate-fade-in">
        <div className="creation-modal">
          <header className="creation-header">
            <Sparkles size={36} className="brand-icon" style={{ color: '#d4af37' }} />
            <h1>Embark on your Coding Quest</h1>
            <p>Define your hero persona to enter the Folklore Academy</p>
          </header>

          <form onSubmit={(e) => {
            e.preventDefault();
            const form = e.target;
            const name = form.charName.value.trim() || 'Hero';
            const companion = form.companion.value;
            const guild = form.guild.value;
            const charData = { name, companion, guild, level: 1, xp: 0 };
            setCharacter(charData);
            localStorage.setItem('pybe_character', JSON.stringify(charData));
          }} className="creation-form">
            
            <div className="form-group">
              <label htmlFor="charName">Hero Name</label>
              <input 
                id="charName"
                name="charName"
                type="text" 
                placeholder="Enter your name..."
                required
                maxLength={16}
                className="creation-input"
              />
            </div>

            <div className="form-group">
              <label>Choose a Mythical Companion</label>
              <div className="custom-radio-grid">
                <label className="radio-card">
                  <input type="radio" name="companion" value="Phoenix" defaultChecked required />
                  <div className="card-content">
                    <span className="card-emoji">🔥</span>
                    <strong>Phoenix</strong>
                    <small>Loop & State tracker</small>
                  </div>
                </label>

                <label className="radio-card">
                  <input type="radio" name="companion" value="Griffin" required />
                  <div className="card-content">
                    <span className="card-emoji">⚡</span>
                    <strong>Griffin</strong>
                    <small>Logic & branch master</small>
                  </div>
                </label>

                <label className="radio-card">
                  <input type="radio" name="companion" value="Forest Owl" required />
                  <div className="card-content">
                    <span className="card-emoji">🦉</span>
                    <strong>Forest Owl</strong>
                    <small>Function specialist</small>
                  </div>
                </label>

                <label className="radio-card">
                  <input type="radio" name="companion" value="Shadow Panther" required />
                  <div className="card-content">
                    <span className="card-emoji">🐈‍⬛</span>
                    <strong>Shadow Panther</strong>
                    <small>List & array speedster</small>
                  </div>
                </label>
              </div>
            </div>

            <div className="form-group">
              <label>Select your Coding Spell Class</label>
              <div className="custom-radio-grid guilds">
                <label className="radio-card">
                  <input type="radio" name="guild" value="Syntax Sorcerer" defaultChecked required />
                  <div className="card-content">
                    <strong>🪄 Syntax Sorcerer</strong>
                    <small>Alchemist of syntax magic</small>
                  </div>
                </label>

                <label className="radio-card">
                  <input type="radio" name="guild" value="Variable Knight" required />
                  <div className="card-content">
                    <strong>🛡️ Variable Knight</strong>
                    <small>Guardian of memory state</small>
                  </div>
                </label>

                <label className="radio-card">
                  <input type="radio" name="guild" value="Loop Wizard" required />
                  <div className="card-content">
                    <strong>🌀 Loop Wizard</strong>
                    <small>Master of repeating loops</small>
                  </div>
                </label>
              </div>
            </div>

            <button type="submit" className="primary btn-embark">
              Embark on Quest <Sparkles size={18} />
            </button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <main className="app-shell">
      {/* XP Toast Notification */}
      {xpNotification && (
        <div className="xp-toast-floater animate-scale-up">
          <Sparkles size={18} style={{ color: '#d4af37' }} /> {xpNotification}
        </div>
      )}

      {/* Level Up Celebration Screen */}
      {showLevelUp && (
        <div className="level-up-overlay">
          <div className="level-up-modal animate-scale-up">
            <Trophy size={60} className="trophy-gold" />
            <h2>Level Up!</h2>
            <p>Your coding capabilities have expanded.</p>
            <div className="level-banner">Level {character?.level}</div>
            <span>+200 Max XP increased</span>
          </div>
        </div>
      )}
      <aside className="sidebar">
        <div className="brand">
          <BookOpen size={30} className="brand-icon" />
          <div>
            <strong>Folklore Academy</strong>
            <span>Python for Beginners</span>
          </div>
        </div>

        {character && (
          <div className="character-card-sidebar animate-fade-in">
            <div className="char-avatar-badge">
              {character.companion === 'Phoenix' && '🔥'}
              {character.companion === 'Griffin' && '⚡'}
              {character.companion === 'Forest Owl' && '🦉'}
              {character.companion === 'Shadow Panther' && '🐈‍⬛'}
            </div>
            <div className="char-info-box">
              <strong>{character.name}</strong>
              <span className="char-guild">{character.guild}</span>
              <div className="char-level-row">
                <span className="level-tag">Lv. {character.level}</span>
                <span className="xp-text">{character.xp} / {character.level * 200} XP</span>
              </div>
              <div className="sidebar-xp-bar">
                <div 
                  className="sidebar-xp-fill"
                  style={{ width: `${(character.xp / (character.level * 200)) * 100}%` }}
                ></div>
              </div>
            </div>
          </div>
        )}

        <label className="search">
          <Search size={18} />
          <input
            value={filters.q}
            onChange={(event) => setFilters({ ...filters, q: event.target.value })}
            placeholder="Search stories..."
          />
        </label>

        <select value={filters.concept} onChange={(event) => setFilters({ ...filters, concept: event.target.value })}>
          <option value="">All Python Concepts</option>
          <option value="loops">Loops & Iterations</option>
          <option value="conditionals">Conditionals (if/else)</option>
          <option value="functions">Functions & Return</option>
          <option value="lists">Lists & Arrays</option>
        </select>

        <div className="scenario-list">
          {scenarios.map((scenario) => {
            const isCompleted = completedScenarios.has(scenario._id);
            return (
              <button
                key={scenario._id}
                className={selected?._id === scenario._id ? 'scenario active' : 'scenario'}
                onClick={() => setSelected(scenario)}
              >
                <div className="scenario-meta">
                  <span className="genre-badge">{scenario.difficulty}</span>
                  {isCompleted && <span className="completed-badge">✓ Completed</span>}
                </div>
                <strong>{scenario.title}</strong>
                <small>{scenario.concepts.join(' / ')}</small>
              </button>
            );
          })}
        </div>
        
        {/* Sandbox loading status */}
        <div className={`sandbox-status-card ${pyodideStatus}`}>
          <div className="status-indicator"></div>
          <div>
            <strong>Python Sandbox Runtime</strong>
            <span>
              {pyodideStatus === 'loading' && 'Initializing WebAssembly...'}
              {pyodideStatus === 'ready' && 'Online (WebAssembly Loaded)'}
              {pyodideStatus === 'error' && 'Offline Fallback Active'}
              {pyodideStatus === 'idle' && 'Ready to load'}
            </span>
          </div>
        </div>
      </aside>

      <section className="workspace">
        {/* Top level view selector tabs */}
        <nav className="workspace-tabs">
          <button 
            className={`tab-btn ${activeTab === 'academy' ? 'active' : ''}`}
            onClick={() => setActiveTab('academy')}
          >
            <BookOpen size={18} /> Learning Academy
          </button>
          <button 
            className={`tab-btn ${activeTab === 'dashboard' ? 'active' : ''}`}
            onClick={() => setActiveTab('dashboard')}
          >
            <ChartNoAxesCombined size={18} /> Progress & Analytics
          </button>

          <div className="workspace-tab-actions">
            <button
              type="button"
              className={`tab-btn custom-story-toggle ${showCustomStoryPanel ? 'active' : ''}`}
              onClick={() => setShowCustomStoryPanel((prev) => !prev)}
            >
              <Sparkles size={17} /> Try Custom Story
              {showCustomStoryPanel ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
            </button>
            <button
              type="button"
              className={`tab-btn nlp-inspector-btn ${showNlpInspector ? 'active' : ''}`}
              onClick={() => setShowNlpInspector((prev) => !prev)}
            >
              <FlaskConical size={17} /> NLP Inspector
            </button>
          </div>
        </nav>

        {/* Collapsible Try Custom Story Input Panel */}
        {showCustomStoryPanel && (
          <section className="panel custom-story-panel animate-fade-in">
            <div className="custom-story-header">
              <div>
                <h3><Sparkles size={18} style={{ color: '#d4af37' }} /> Custom Story NLP Quiz Generator</h3>
                <p>Paste any short story or fable, pick a Python topic, and watch the spaCy + AST pipeline build an interactive quiz.</p>
              </div>
              <div className="preset-chips">
                <button
                  type="button"
                  className="preset-chip"
                  onClick={() => {
                    setCustomTitle('The Fox and the Crow');
                    setCustomTopic('Conditionals');
                    setCustomStoryText('A black Crow perched on a high branch holding cheese in her beak. A sly Fox spotted the cheese and praised her feathers. When he asked the Crow to sing a song, she opened her beak. The cheese fell onto the grass, and the Fox snatched the prize.');
                  }}
                >
                  Preset: Fox & Crow
                </button>
                <button
                  type="button"
                  className="preset-chip"
                  onClick={() => {
                    setCustomTitle('The Ant and the Grasshopper');
                    setCustomTopic('Loops');
                    setCustomStoryText('All summer, a diligent Ant gathered wheat grains and carried them into a warm nest. Nearby, a carefree Grasshopper played his violin and sang songs. Whenever the Ant warned him about winter, he laughed. When snow covered the meadow, the Ant shared spare corn with the Grasshopper.');
                  }}
                >
                  Preset: Ant & Grasshopper
                </button>
              </div>
            </div>

            <form onSubmit={handleGenerateCustomQuiz} className="custom-story-form">
              <div className="custom-story-row">
                <input
                  type="text"
                  value={customTitle}
                  onChange={(e) => setCustomTitle(e.target.value)}
                  placeholder="Story Title (optional, auto-detected if blank)"
                  className="custom-input"
                />
                <select
                  value={customTopic}
                  onChange={(e) => setCustomTopic(e.target.value)}
                  className="custom-select"
                >
                  <option value="Variables">Topic: Variables</option>
                  <option value="Lists/Dicts">Topic: Lists / Dicts</option>
                  <option value="Loops">Topic: Loops</option>
                  <option value="Conditionals">Topic: Conditionals</option>
                  <option value="Functions">Topic: Functions</option>
                </select>
              </div>

              <textarea
                value={customStoryText}
                onChange={(e) => setCustomStoryText(e.target.value)}
                placeholder="Paste your short fable or story here (3-6 sentences work best)..."
                rows={4}
                className="custom-textarea"
                required
              />

              {customError && <div className="custom-error-banner">{customError}</div>}

              <div className="custom-story-footer">
                <span className="ast-badge"><CheckCircle size={14} /> spaCy NER + Dependency Parsing + ast.parse() Validation</span>
                <button type="submit" className="primary" disabled={isGeneratingQuiz}>
                  <Sparkles size={16} /> {isGeneratingQuiz ? 'Running NLP Pipeline...' : 'Generate Animated Quiz'}
                </button>
              </div>
            </form>
          </section>
        )}

        {activeTab === 'dashboard' ? (
          <div className="dashboard-view animate-fade-in" style={{ display: 'grid', gap: '28px' }}>
            <header className="hero">
              <div>
                <p>Traditional folklore meets Python programming</p>
                <h1>Read fables. Mutate states. Code solutions.</h1>
              </div>
              <div className="hero-stats">
                <span>{analytics?.sessionCount || 0}<small>Stories Solved</small></span>
                <span>{completedScenarios.size}/{scenarios.length || 4}<small>Fables Completed</small></span>
                <span>{analytics?.averagePromptScore || 0}%<small>MCQ Accuracy</small></span>
              </div>
            </header>

            <section className="dashboard">
              <div className="panel">
                <div className="section-title"><ChartNoAxesCombined size={20} /><h2>Concept Mastery Levels</h2></div>
                <Analytics analytics={analytics} />
              </div>
              <div className="panel">
                <div className="section-title"><Route size={20} /><h2>Learning Roadmap</h2></div>
                <Roadmap roadmap={roadmap} />
              </div>
              <div className="panel">
                <div className="section-title"><MessageSquareText size={20} /><h2>Activity Ledger</h2></div>
                <SessionList sessions={sessions} />
              </div>
            </section>
          </div>
        ) : (
          <div className="academy-view animate-fade-in">
            {selected ? (
              <div className="learning-workspace-container">
                {/* Stepper Header */}
                <div className="stepper">
                  <button
                    className={`step-btn ${currentStep === 1 ? 'active' : ''} ${currentStep > 1 ? 'completed' : ''}`}
                    onClick={() => setCurrentStep(1)}
                  >
                    <span className="step-number">1</span>
                    <span className="step-text">The Story</span>
                  </button>
                  <div className="step-divider"></div>
                  <button
                    className={`step-btn ${currentStep === 2 ? 'active' : ''} ${currentStep > 2 ? 'completed' : ''}`}
                    onClick={() => setCurrentStep(2)}
                  >
                    <span className="step-number">2</span>
                    <span className="step-text">Python Concepts</span>
                  </button>
                  <div className="step-divider"></div>
                  <button
                    className={`step-btn ${currentStep === 3 ? 'active' : ''}`}
                    onClick={() => setCurrentStep(3)}
                  >
                    <span className="step-number">3</span>
                    <span className="step-text">Quiz & Sandbox</span>
                  </button>
                </div>

                {/* Companion Speech Bubble Widget */}
                {character && (
                  <div className="companion-widget-box animate-fade-in">
                    <div className="companion-avatar">
                      {character.companion === 'Phoenix' && '🔥'}
                      {character.companion === 'Griffin' && '⚡'}
                      {character.companion === 'Forest Owl' && '🦉'}
                      {character.companion === 'Shadow Panther' && '🐈‍⬛'}
                    </div>
                    <div className="companion-speech-bubble">
                      <strong className="companion-name-badge">
                        {character.companion} Companion
                      </strong>
                      <p className="companion-speech-text">
                        {getCompanionSpeech()}
                      </p>
                    </div>
                  </div>
                )}

                {/* Step Contents */}
                <div className="step-content-pane">
                  {currentStep === 1 && (
                    <div className="story-step-view animate-fade-in">
                      <div className="panel storybook-panel">
                        <div className="section-title">
                          <Compass size={20} />
                          <h2>Chapter: {selected.title}</h2>
                          <span className="genre-badge" style={{ marginLeft: 'auto', background: '#d4af37', color: '#0b1a11', padding: '4px 10px', borderRadius: '20px' }}>
                            {selected.difficulty}
                          </span>
                        </div>
                        
                        {/* Render custom fables illustrations */}
                        {renderFolkloreSVG()}

                        <div className="story-meta-info">
                          <strong>Folklore Origin:</strong> {selected.context}
                        </div>

                        <div className="story-text-container">
                          <h3>The Story</h3>
                          <p className="story-text">{selected.storyText}</p>
                        </div>

                        <div className="step-navigation-bar">
                          <div></div> {/* Spacer */}
                          <button 
                            className="primary next-step-btn"
                            onClick={() => setCurrentStep(2)}
                          >
                            Learn Concepts <ChevronRight size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentStep === 2 && (
                    <div className="concepts-step-view animate-fade-in">
                      <div className="panel concepts-panel">
                        <div className="section-title">
                          <Lightbulb size={20} />
                          <h2>Concept Mapping: {selected.title}</h2>
                        </div>

                        <div className="concept-intro-box" style={{ background: '#f6fdf9', border: '1px solid #cce1ce', padding: '16px', borderRadius: '12px', marginBottom: '24px' }}>
                          <p style={{ margin: '0 0 10px 0', fontSize: '0.98rem', color: '#1b452f' }}>
                            In this chapter, the events of the fable serves as metaphors for fundamental Python concepts:
                          </p>
                          {selected.pythonConcept && (
                            <div className="concept-focus-banner" style={{ fontSize: '0.9rem', color: '#27ae60', fontWeight: 'bold' }}>
                              Key focus: {selected.pythonConcept}
                            </div>
                          )}
                        </div>

                        <div className="concept-mapping-details-list" style={{ display: 'grid', gap: '20px', marginBottom: '28px' }}>
                          {selected.title.includes('Hare') && (
                            <>
                              <div className="concept-mapping-row" style={{ display: 'flex', gap: '16px', background: '#faf8f4', border: '1px solid #e3decb', padding: '16px', borderRadius: '12px' }}>
                                <div className="mapping-icon-col" style={{ fontSize: '2rem' }}>🐢</div>
                                <div className="mapping-desc-col">
                                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0d1e15' }}>Tortoise Movement</h3>
                                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#55665c', lineHeight: '1.4' }}>The Tortoise crawls steadily step-by-step. This is represented by an iterative loop that increments a position variable over time.</p>
                                  <code style={{ fontFamily: 'monospace', fontSize: '0.86rem', background: '#eaeee9', padding: '4px 8px', borderRadius: '4px', color: '#1b452f' }}>tortoise_position += tortoise_speed</code>
                                </div>
                              </div>
                              <div className="concept-mapping-row" style={{ display: 'flex', gap: '16px', background: '#faf8f4', border: '1px solid #e3decb', padding: '16px', borderRadius: '12px' }}>
                                <div className="mapping-icon-col" style={{ fontSize: '2rem' }}>💤</div>
                                <div className="mapping-desc-col">
                                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0d1e15' }}>Hare Sleeping Nap</h3>
                                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#55665c', lineHeight: '1.4' }}>The Hare halts his progress mid-race. In Python, we exit a loop early using the <code>break</code> statement, or bypass calculations for a condition.</p>
                                  <code style={{ fontFamily: 'monospace', fontSize: '0.86rem', background: '#eaeee9', padding: '4px 8px', borderRadius: '4px', color: '#1b452f' }}>break</code>
                                </div>
                              </div>
                              <div className="concept-mapping-row" style={{ display: 'flex', gap: '16px', background: '#faf8f4', border: '1px solid #e3decb', padding: '16px', borderRadius: '12px' }}>
                                <div className="mapping-icon-col" style={{ fontSize: '2rem' }}>🏁</div>
                                <div className="mapping-desc-col">
                                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0d1e15' }}>Finish Line Check</h3>
                                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#55665c', lineHeight: '1.4' }}>The loop continues ticking until one of the runners reaches the finish line. This is a termination boundary conditional check.</p>
                                  <code style={{ fontFamily: 'monospace', fontSize: '0.86rem', background: '#eaeee9', padding: '4px 8px', borderRadius: '4px', color: '#1b452f' }}>{"if tortoise_position >= finish_line:"}</code>
                                </div>
                              </div>
                            </>
                          )}

                          {selected.title.includes('Monkey') && (
                            <>
                              <div className="concept-mapping-row" style={{ display: 'flex', gap: '16px', background: '#faf8f4', border: '1px solid #e3decb', padding: '16px', borderRadius: '12px' }}>
                                <div className="mapping-icon-col" style={{ fontSize: '2rem' }}>🐒</div>
                                <div className="mapping-desc-col">
                                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0d1e15' }}>Monkey on Tree</h3>
                                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#55665c', lineHeight: '1.4' }}>When the monkey is located in the tree, he is safe. This represents a boolean value evaluated within a state check.</p>
                                  <code style={{ fontFamily: 'monospace', fontSize: '0.86rem', background: '#eaeee9', padding: '4px 8px', borderRadius: '4px', color: '#1b452f' }}>monkey_safe = True</code>
                                </div>
                              </div>
                              <div className="concept-mapping-row" style={{ display: 'flex', gap: '16px', background: '#faf8f4', border: '1px solid #e3decb', padding: '16px', borderRadius: '12px' }}>
                                <div className="mapping-icon-col" style={{ fontSize: '2rem' }}>🐊</div>
                                <div className="mapping-desc-col">
                                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0d1e15' }}>Crocodile's Back</h3>
                                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#55665c', lineHeight: '1.4' }}>If the monkey leaves the tree, he is in danger. This is handled under the alternative <code>else</code> branch of the conditional statement.</p>
                                  <code style={{ fontFamily: 'monospace', fontSize: '0.86rem', background: '#eaeee9', padding: '4px 8px', borderRadius: '4px', color: '#1b452f' }}>else: monkey_safe = False</code>
                                </div>
                              </div>
                              <div className="concept-mapping-row" style={{ display: 'flex', gap: '16px', background: '#faf8f4', border: '1px solid #e3decb', padding: '16px', borderRadius: '12px' }}>
                                <div className="mapping-icon-col" style={{ fontSize: '2rem' }}>🎭</div>
                                <div className="mapping-desc-col">
                                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0d1e15' }}>Truth vs Deception</h3>
                                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#55665c', lineHeight: '1.4' }}>The conditional logic changes based on whether the crocodile reveals the truth mid-river, triggering nested conditional branches.</p>
                                  <code style={{ fontFamily: 'monospace', fontSize: '0.86rem', background: '#eaeee9', padding: '4px 8px', borderRadius: '4px', color: '#1b452f' }}>if crocodile_reveals_truth:</code>
                                </div>
                              </div>
                            </>
                          )}

                          {selected.title.includes('Goose') && (
                            <>
                              <div className="concept-mapping-row" style={{ display: 'flex', gap: '16px', background: '#faf8f4', border: '1px solid #e3decb', padding: '16px', borderRadius: '12px' }}>
                                <div className="mapping-icon-col" style={{ fontSize: '2rem' }}>🪿</div>
                                <div className="mapping-desc-col">
                                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0d1e15' }}>Laying a Golden Egg</h3>
                                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#55665c', lineHeight: '1.4' }}>Laying an egg is modeled as a reusable function that runs a block of code and updates the egg inventory.</p>
                                  <code style={{ fontFamily: 'monospace', fontSize: '0.86rem', background: '#eaeee9', padding: '4px 8px', borderRadius: '4px', color: '#1b452f' }}>def lay_golden_egg():</code>
                                </div>
                              </div>
                              <div className="concept-mapping-row" style={{ display: 'flex', gap: '16px', background: '#faf8f4', border: '1px solid #e3decb', padding: '16px', borderRadius: '12px' }}>
                                <div className="mapping-icon-col" style={{ fontSize: '2rem' }}>🥚</div>
                                <div className="mapping-desc-col">
                                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0d1e15' }}>Egg Yield</h3>
                                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#55665c', lineHeight: '1.4' }}>The function yields 1 egg when executed successfully. This represents returning a value from a function.</p>
                                  <code style={{ fontFamily: 'monospace', fontSize: '0.86rem', background: '#eaeee9', padding: '4px 8px', borderRadius: '4px', color: '#1b452f' }}>return 1</code>
                                </div>
                              </div>
                              <div className="concept-mapping-row" style={{ display: 'flex', gap: '16px', background: '#faf8f4', border: '1px solid #e3decb', padding: '16px', borderRadius: '12px' }}>
                                <div className="mapping-icon-col" style={{ fontSize: '2rem' }}>🪓</div>
                                <div className="mapping-desc-col">
                                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0d1e15' }}>Killing the Goose</h3>
                                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#55665c', lineHeight: '1.4' }}>The farmer kills the goose, mutating its live state. A boolean variable acts as a state flag to block function execution.</p>
                                  <code style={{ fontFamily: 'monospace', fontSize: '0.86rem', background: '#eaeee9', padding: '4px 8px', borderRadius: '4px', color: '#1b452f' }}>goose_alive = False</code>
                                </div>
                              </div>
                            </>
                          )}

                          {selected.title.includes('Pitcher') && (
                            <>
                              <div className="concept-mapping-row" style={{ display: 'flex', gap: '16px', background: '#faf8f4', border: '1px solid #e3decb', padding: '16px', borderRadius: '12px' }}>
                                <div className="mapping-icon-col" style={{ fontSize: '2rem' }}>🪨</div>
                                <div className="mapping-desc-col">
                                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0d1e15' }}>Dropping Pebbles</h3>
                                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#55665c', lineHeight: '1.4' }}>Dropping a pebble changes the contents of the pitcher list. In Python, lists are mutated by appending values.</p>
                                  <code style={{ fontFamily: 'monospace', fontSize: '0.86rem', background: '#eaeee9', padding: '4px 8px', borderRadius: '4px', color: '#1b452f' }}>pebbles.append("pebble")</code>
                                </div>
                              </div>
                              <div className="concept-mapping-row" style={{ display: 'flex', gap: '16px', background: '#faf8f4', border: '1px solid #e3decb', padding: '16px', borderRadius: '12px' }}>
                                <div className="mapping-icon-col" style={{ fontSize: '2rem' }}>🏺</div>
                                <div className="mapping-desc-col">
                                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0d1e15' }}>The Pitcher List</h3>
                                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#55665c', lineHeight: '1.4' }}>A list structure acts as the container holding all the pebbles. We initialize it as an empty list.</p>
                                  <code style={{ fontFamily: 'monospace', fontSize: '0.86rem', background: '#eaeee9', padding: '4px 8px', borderRadius: '4px', color: '#1b452f' }}>pebbles_in_pitcher = []</code>
                                </div>
                              </div>
                              <div className="concept-mapping-row" style={{ display: 'flex', gap: '16px', background: '#faf8f4', border: '1px solid #e3decb', padding: '16px', borderRadius: '12px' }}>
                                <div className="mapping-icon-col" style={{ fontSize: '2rem' }}>📏</div>
                                <div className="mapping-desc-col">
                                  <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0d1e15' }}>Checking Count</h3>
                                  <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#55665c', lineHeight: '1.4' }}>The crow checks whether enough pebbles are in the pitcher by retrieving the list length using the <code>len()</code> function.</p>
                                  <code style={{ fontFamily: 'monospace', fontSize: '0.86rem', background: '#eaeee9', padding: '4px 8px', borderRadius: '4px', color: '#1b452f' }}>len(pebbles_in_pitcher)</code>
                                </div>
                              </div>
                            </>
                          )}

                          {selected.conceptMappings && selected.conceptMappings.length > 0 && (
                            <>
                              {selected.conceptMappings.map((mapping, mIdx) => (
                                <div key={mIdx} className="concept-mapping-row" style={{ display: 'flex', gap: '16px', background: '#faf8f4', border: '1px solid #e3decb', padding: '16px', borderRadius: '12px' }}>
                                  <div className="mapping-icon-col" style={{ fontSize: '2rem' }}>{mapping.icon || '🧩'}</div>
                                  <div className="mapping-desc-col">
                                    <h3 style={{ margin: '0 0 6px 0', fontSize: '1.05rem', color: '#0d1e15' }}>{mapping.title}</h3>
                                    <p style={{ margin: '0 0 8px 0', fontSize: '0.9rem', color: '#55665c', lineHeight: '1.4' }}>{mapping.description}</p>
                                    <code style={{ fontFamily: 'monospace', fontSize: '0.86rem', background: '#eaeee9', padding: '4px 8px', borderRadius: '4px', color: '#1b452f' }}>{mapping.code}</code>
                                  </div>
                                </div>
                              ))}
                            </>
                          )}
                        </div>

                        {/* Step 2 Mini Quiz */}
                        {(() => {
                          const quiz = getMiniQuizData(selected);
                          if (!quiz) return null;
                          const chosenIdx = miniQuizAnswers[selected._id];
                          const isSubmitted = miniQuizSubmitted[selected._id];
                          const isCorrect = chosenIdx === quiz.correctIndex;

                          return (
                            <div className="mini-quiz-card" style={{ marginTop: '28px', background: '#faf8f4', border: '1px solid #cfc6b5', borderRadius: '12px', padding: '20px' }}>
                              <h3 style={{ margin: '0 0 12px 0', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '1.05rem', color: '#0d1e15' }}>
                                <Brain size={18} style={{ color: '#d4af37' }} /> {quiz.title}
                              </h3>
                              
                              <pre style={{ background: '#09120c', color: '#a9fbc6', padding: '12px', borderRadius: '8px', fontSize: '0.86rem', fontFamily: 'monospace', margin: '0 0 16px 0', whiteSpace: 'pre' }}>
                                {quiz.code}
                              </pre>
                              
                              <p style={{ fontWeight: '700', fontSize: '0.92rem', margin: '0 0 12px 0' }}>{quiz.question}</p>
                              
                              <div className="mini-quiz-options" style={{ display: 'grid', gap: '8px', marginBottom: '16px' }}>
                                {quiz.options.map((opt, oIdx) => {
                                  let optClass = 'mcq-option-btn';
                                  if (isSubmitted) {
                                    if (oIdx === quiz.correctIndex) {
                                      optClass += ' correct';
                                    } else if (oIdx === chosenIdx) {
                                      optClass += ' incorrect';
                                    } else {
                                      optClass += ' disabled';
                                    }
                                  } else if (chosenIdx === oIdx) {
                                    optClass += ' selected';
                                  }

                                  return (
                                    <button
                                      key={oIdx}
                                      className={optClass}
                                      disabled={isSubmitted}
                                      onClick={() => {
                                        setMiniQuizAnswers({ ...miniQuizAnswers, [selected._id]: oIdx });
                                        setMiniQuizSubmitted({ ...miniQuizSubmitted, [selected._id]: true });
                                        if (oIdx === quiz.correctIndex) {
                                          gainXp(50);
                                        }
                                      }}
                                    >
                                      {opt}
                                    </button>
                                  );
                                })}
                              </div>

                              {isSubmitted && (
                                <div className={`mcq-explanation ${isCorrect ? 'correct-banner' : 'incorrect-banner'}`} style={{ padding: '12px', borderRadius: '8px', fontSize: '0.86rem' }}>
                                  <strong>{isCorrect ? '✓ Correct Concept Check!' : '✗ Incorrect Answer'}</strong>
                                  <p style={{ margin: '4px 0 0 0' }}>{quiz.explanation}</p>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        <div className="step-navigation-bar" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <button 
                            className="btn-back"
                            style={{ border: '1px solid #cfc6b5', borderRadius: '8px', background: '#faf8f4', padding: '12px 18px', cursor: 'pointer', fontWeight: '700', color: '#313f37', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                            onClick={() => setCurrentStep(1)}
                          >
                            <ArrowLeft size={16} /> Back to Story
                          </button>
                          <button 
                            className="primary next-step-btn"
                            onClick={() => setCurrentStep(3)}
                          >
                            Proceed to Quiz & Sandbox <ChevronRight size={18} />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {currentStep === 3 && (
                    <div className="assessment-step-view animate-fade-in">
                      <div className="main-grid">
                        {/* MCQ Panel */}
                        {selected.mcqList && selected.mcqList.length > 0 && (
                          <article className="panel mcq-panel">
                            <div className="section-title">
                              <Brain size={20} />
                              <h2>Story Abstraction Questions</h2>
                            </div>
                            
                            <div className="mcq-stack">
                              {selected.mcqList.map((mcq, idx) => {
                                const key = `${selected._id}-${idx}`;
                                const chosenIdx = selectedAnswers[key];
                                const isSubmitted = submittedAnswers[key];
                                const isCorrect = chosenIdx === mcq.correctIndex;

                                return (
                                  <div key={idx} className="mcq-item">
                                    {mcq.questionType && (
                                      <span className={`question-type-pill ${mcq.questionType}`}>
                                        {mcq.questionType === 'fill_in_blank'
                                          ? 'Fill-in-the-Blank Code'
                                          : mcq.questionType === 'output_prediction'
                                            ? 'Output Prediction'
                                            : 'Story Concept MCQ'}
                                      </span>
                                    )}
                                    <p className="mcq-question"><strong>Q{idx + 1}:</strong> {mcq.question}</p>
                                    {mcq.code && (
                                      <pre className="mcq-code-block">{mcq.code}</pre>
                                    )}
                                    <div className="mcq-options">
                                      {mcq.options.map((opt, optIdx) => {
                                        let optionClass = 'mcq-option-btn';
                                        if (isSubmitted) {
                                          if (optIdx === mcq.correctIndex) {
                                            optionClass += ' correct';
                                          } else if (optIdx === chosenIdx) {
                                            optionClass += ' incorrect';
                                          } else {
                                            optionClass += ' disabled';
                                          }
                                        } else if (chosenIdx === optIdx) {
                                          optionClass += ' selected';
                                        }

                                        return (
                                          <button
                                            key={optIdx}
                                            className={optionClass}
                                            onClick={() => handleMcqSelect(idx, optIdx)}
                                            disabled={isSubmitted}
                                          >
                                            {opt}
                                          </button>
                                        );
                                      })}
                                    </div>

                                    {isSubmitted && (
                                      <div className={`mcq-explanation ${isCorrect ? 'correct-banner' : 'incorrect-banner'}`}>
                                        <strong>{isCorrect ? '✓ Correct Abstraction!' : '✗ Incorrect Concept Mapping'}</strong>
                                        <p>{mcq.explanation}</p>
                                      </div>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                            
                            <div style={{ marginTop: '24px' }}>
                              <button 
                                className="btn-back"
                                style={{ border: '1px solid #cfc6b5', borderRadius: '8px', background: '#faf8f4', padding: '12px 18px', cursor: 'pointer', fontWeight: '700', color: '#313f37', display: 'inline-flex', alignItems: 'center', gap: '8px' }}
                                onClick={() => setCurrentStep(2)}
                              >
                                <ArrowLeft size={16} /> Back to Concepts
                              </button>
                            </div>
                          </article>
                        )}

                        {/* Code execution Panel */}
                        <article className="panel runner-panel">
                          <div className="section-title">
                            <Code2 size={20} />
                            <h2>Interactive Python Sandbox</h2>
                          </div>
                          
                          <div className="sandbox-workspace">
                            <div className="code-editor-header">
                              <span>Python Code Sandbox (Editable)</span>
                              <button 
                                onClick={runPythonCode}
                                className="primary btn-run"
                                disabled={isRunning}
                              >
                                <Play size={16} /> {isRunning ? 'Running...' : 'Run Code'}
                              </button>
                            </div>
                            
                            <div className="editor-container">
                              <textarea
                                value={userCode}
                                onChange={(e) => setUserCode(e.target.value)}
                                className="code-textarea"
                                spellCheck="false"
                              />
                            </div>

                            <div className="console-title">Execution Console Output</div>
                            <pre className="sandbox-console">
                              {consoleOutput}
                            </pre>

                            {/* Submission Action */}
                            <div className="completion-action-bar">
                              <button
                                onClick={submitStoryProgression}
                                className="primary completion-btn"
                                disabled={!isMcqCompleted || !isSaved}
                              >
                                <Award size={18} /> Complete Chapter & Save Progress
                              </button>
                              {(!isMcqCompleted || !isSaved) && (
                                <span className="completion-requirement-tip">
                                  {!isMcqCompleted && '• Answer all questions correctly '}
                                  {!isSaved && '• Execute the Python code in sandbox '}
                                  to complete this fable.
                                </span>
                              )}
                            </div>
                          </div>
                        </article>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="select-prompt-pane">
                <Sparkles size={40} className="prompt-icon" />
                <h2>Begin Your Folklore Journey</h2>
                <p>Select a fable from the left sidebar to start learning Python programming through classic literature.</p>
              </div>
            )}
          </div>
        )}
      </section>

      {showNlpInspector && (
        <NlpInspectorModal
          selected={selected}
          nlpAnalysis={selected ? (selected.nlpAnalysis || nlpAnalysisCache[selected._id]) : null}
          isAnalyzing={isAnalyzingNlp}
          metrics={nlpMetrics}
          error={nlpError}
          onClose={() => setShowNlpInspector(false)}
        />
      )}
    </main>
  );
}

function Analytics({ analytics }) {
  const concepts = Object.entries(analytics?.conceptCounts || {});
  return (
    <div className="analytics-list">
      {concepts.length ? concepts.map(([name, count]) => (
        <div key={name} className="analytics-item">
          <span className="concept-label">{name}</span>
          <div className="progress-bar-container">
            <div 
              className="progress-bar-fill" 
              style={{ width: `${Math.min(count * 20, 100)}%` }}
            ></div>
          </div>
          <strong className="concept-score">{count}</strong>
        </div>
      )) : <p>Complete fables above to begin mastering concepts.</p>}
    </div>
  );
}

function Roadmap({ roadmap }) {
  return (
    <div className="roadmap">
      {roadmap.map((phase) => (
        <article key={phase.phase}>
          <strong>{phase.phase}</strong>
          <div>
            <h3>{phase.title}</h3>
            <p>{phase.summary}</p>
            <small>{phase.items.join(' / ')}</small>
          </div>
        </article>
      ))}
    </div>
  );
}

function SessionList({ sessions }) {
  return (
    <div className="sessions">
      {sessions.length ? sessions.slice(0, 6).map((session) => (
        <article key={session._id}>
          <Play size={16} className="play-ledger-icon" />
          <div>
            <strong>{session.scenario?.title}</strong>
            <span className="ledger-mastery-signals">
              {session.masterySignals.join(' | ')}
            </span>
            <small className="session-date">
              {new Date(session.createdAt).toLocaleDateString(undefined, {
                month: 'short',
                day: 'numeric',
                hour: '2-digit',
                minute: '2-digit'
              })}
            </small>
          </div>
        </article>
      )) : <p>No completed story sessions yet.</p>}
    </div>
  );
}

// Standalone helper function for Step 2 mini quizzes
function getMiniQuizData(selected) {
  if (!selected) return null;
  if (selected.miniQuiz) return selected.miniQuiz;
  if (selected.title.includes('Hare')) {
    return {
      title: 'Concept Check: Loop Iteration',
      code: `tortoise_position = 0\ntortoise_speed = 2\n\nfor tick in range(3):\n    tortoise_position += tortoise_speed\n\nprint(tortoise_position)`,
      question: 'What value is printed for tortoise_position after the loop completes?',
      options: ['2', '4', '6', '8'],
      correctIndex: 2,
      explanation: 'The loop runs 3 times (tick=0, tick=1, tick=2). Each iteration adds 2 to tortoise_position, so it goes 0 -> 2 -> 4 -> 6.'
    };
  }
  if (selected.title.includes('Monkey')) {
    return {
      title: 'Concept Check: Conditionals',
      code: `monkey_location = "Tree"\nsafe = False\n\nif monkey_location == "Tree":\n    safe = True\nelse:\n    safe = False\n\nprint(safe)`,
      question: 'What value is printed for the safe flag?',
      options: ['True', 'False', 'None', 'Error'],
      correctIndex: 0,
      explanation: 'Since monkey_location is exactly equal to "Tree", the condition in the "if" block is True, assigning safe = True.'
    };
  }
  if (selected.title.includes('Goose')) {
    return {
      title: 'Concept Check: Functions & Return',
      code: `def lay_golden_egg(goose_alive):\n    if goose_alive:\n        return 1\n    else:\n        return 0\n\negg = lay_golden_egg(False)\nprint(egg)`,
      question: 'What is printed for egg when the goose is dead?',
      options: ['1', '0', 'None', 'Error'],
      correctIndex: 1,
      explanation: 'Since the argument passed to lay_golden_egg is False, the "else" block executes, returning 0.'
    };
  }
  if (selected.title.includes('Pitcher')) {
    return {
      title: 'Concept Check: Lists',
      code: `pebbles = ["stone"]\npebbles.append("stone")\npebbles.append("stone")\nprint(len(pebbles))`,
      question: 'What length is printed for pebbles?',
      options: ['1', '2', '3', '0'],
      correctIndex: 2,
      explanation: 'The list starts with 1 item. We append 2 more items. The final list length is 1 + 2 = 3.'
    };
  }
  return null;
}

function renderHighlightedStory(text, spans) {
  if (!text) return null;
  if (!spans || spans.length === 0) return <span>{text}</span>;

  const sorted = [...spans].sort((a, b) => a.start_char - b.start_char);
  const parts = [];
  let cursor = 0;

  sorted.forEach((span, idx) => {
    if (span.start_char < cursor || span.end_char > text.length) return;
    if (span.start_char > cursor) {
      parts.push(<span key={`t-${idx}`}>{text.slice(cursor, span.start_char)}</span>);
    }
    const isChar = span.entity_type === 'Character';
    parts.push(
      <mark
        key={`e-${idx}`}
        className={`ner-highlight ${isChar ? 'ner-char' : 'ner-obj'}`}
        title={`${span.entity_type} (${span.source}) -> ${span.python_var}`}
      >
        {text.slice(span.start_char, span.end_char)}
        <span className="ner-inline-tag">{isChar ? 'CHAR' : 'OBJ'}</span>
      </mark>
    );
    cursor = span.end_char;
  });

  if (cursor < text.length) {
    parts.push(<span key="t-end">{text.slice(cursor)}</span>);
  }
  return parts;
}

function NlpInspectorModal({ selected, nlpAnalysis, isAnalyzing, metrics, error, onClose }) {
  const cleanedText = nlpAnalysis?.preprocessed?.cleaned_text || selected?.storyText || '';
  const entitySpans = nlpAnalysis?.entity_spans || [];
  const characters = nlpAnalysis?.characters || [];
  const objects = nlpAnalysis?.objects || [];
  const corefs = nlpAnalysis?.preprocessed?.coreferences || [];
  const triplets = nlpAnalysis?.triplets || [];
  const cues = nlpAnalysis?.cues || [];

  const baseline = metrics?.baseline;
  const proposed = metrics?.proposed;

  return (
    <div className="nlp-modal-backdrop" onClick={onClose}>
      <div className="nlp-modal-card animate-scale-up" onClick={(e) => e.stopPropagation()}>
        <header className="nlp-modal-header">
          <div className="nlp-modal-title">
            <FlaskConical size={22} style={{ color: '#d4af37' }} />
            <div>
              <h2>NLP Pipeline Inspector</h2>
              <p>
                {selected ? `Inspecting "${selected.title}"` : 'Select a story to inspect'}
                {selected?.astVerification?.allValid && ' • ast.parse() Verified (100%)'}
              </p>
            </div>
          </div>
          <button type="button" className="nlp-close-btn" onClick={onClose} aria-label="Close NLP Inspector">
            <X size={20} />
          </button>
        </header>

        <div className="nlp-modal-body">
          {error && <div className="custom-error-banner">{error}</div>}
          {isAnalyzing && <p className="nlp-loading">Running spaCy en_core_web_sm pipeline...</p>}

          {/* Section 1: Highlighted NER & Noun-Chunk Badges */}
          <section className="nlp-section">
            <div className="nlp-section-head">
              <h3>1. NER &amp; Noun-Chunk Entity Extraction</h3>
              <div className="ner-legend">
                <span className="legend-pill char">Character → Python Variable</span>
                <span className="legend-pill obj">Object → Data Structure</span>
              </div>
            </div>

            {cleanedText ? (
              <div className="ner-story-box">
                {renderHighlightedStory(cleanedText, entitySpans)}
              </div>
            ) : (
              <p>No story text selected.</p>
            )}

            <div className="entity-badge-grid">
              {characters.map((charItem, idx) => (
                <div key={`c-${idx}`} className="entity-map-badge char">
                  <div className="entity-map-top">
                    <strong>{charItem.name}</strong>
                    <span className="source-tag">{charItem.source}</span>
                  </div>
                  <div className="entity-map-arrow">
                    Character → <code>{charItem.python_var}</code>
                  </div>
                </div>
              ))}
              {objects.map((objItem, idx) => (
                <div key={`o-${idx}`} className="entity-map-badge obj">
                  <div className="entity-map-top">
                    <strong>{objItem.name}</strong>
                    <span className="source-tag">{objItem.python_mapping}</span>
                  </div>
                  <div className="entity-map-arrow">
                    Object → <code>{objItem.python_var}</code>
                  </div>
                </div>
              ))}
            </div>

            {corefs.length > 0 && (
              <div className="coref-strip">
                <strong>Coreference Resolution:</strong>
                {corefs.map((c, idx) => (
                  <span key={idx} className="coref-chip">
                    &ldquo;{c.pronoun}&rdquo; → {c.resolved_to}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Section 2: Dependency Triplets Table */}
          <section className="nlp-section">
            <div className="nlp-section-head">
              <h3>2. Dependency Parsing Triplets (Subject → Verb → Object)</h3>
              <span className="triplet-count-pill">{triplets.length} triplets extracted</span>
            </div>

            {triplets.length > 0 ? (
              <div className="nlp-table-wrap">
                <table className="nlp-table">
                  <thead>
                    <tr>
                      <th>Subject (nsubj)</th>
                      <th>Verb (ROOT)</th>
                      <th>Object (dobj / pobj)</th>
                      <th>Dependency Pattern</th>
                      <th>Triggered Python Construct</th>
                    </tr>
                  </thead>
                  <tbody>
                    {triplets.map((t, idx) => (
                      <tr key={idx}>
                        <td><strong>{t.subject}</strong></td>
                        <td><code>{t.verb}</code></td>
                        <td>{t.object}</td>
                        <td><small>{t.dep_pattern}</small></td>
                        <td><span className="construct-pill">{t.python_construct}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="nlp-empty-note">No SVO triplets extracted yet for this passage.</p>
            )}

            {cues.length > 0 && (
              <div className="coref-strip" style={{ marginTop: '10px' }}>
                <strong>Syntactic Cues (advcl):</strong>
                {cues.map((cue, idx) => (
                  <span key={idx} className="cue-chip">
                    {cue.cue_type} ({cue.marker}) → {cue.python_construct}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Section 3: Live Evaluation Metrics from results/metrics.json */}
          <section className="nlp-section">
            <div className="nlp-section-head">
              <h3>3. Live Benchmark Metrics (results/metrics.json)</h3>
              {metrics && (
                <span className="triplet-count-pill">
                  {metrics.num_stories} Gold Fables • {proposed?.ast_snippets_checked || 0} AST Checks
                </span>
              )}
            </div>

            {baseline && proposed ? (
              <div className="metrics-comparison-grid">
                <div className="nlp-table-wrap">
                  <table className="nlp-table">
                    <thead>
                      <tr>
                        <th>Evaluation Metric</th>
                        <th>Baseline (Regex + POS)</th>
                        <th>Proposed (Coref + NER + Dep)</th>
                        <th>Delta</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td>Entity Precision / Recall / <strong>F1</strong></td>
                        <td>{baseline.entities.precision.toFixed(3)} / {baseline.entities.recall.toFixed(3)} / <strong>{baseline.entities.f1.toFixed(3)}</strong></td>
                        <td>{proposed.entities.precision.toFixed(3)} / {proposed.entities.recall.toFixed(3)} / <strong className="metric-win">{proposed.entities.f1.toFixed(3)}</strong></td>
                        <td className="metric-win">+{(proposed.entities.f1 - baseline.entities.f1).toFixed(3)}</td>
                      </tr>
                      <tr>
                        <td>SVO Triplet Precision / Recall / <strong>F1</strong></td>
                        <td>{baseline.triplets.precision.toFixed(3)} / {baseline.triplets.recall.toFixed(3)} / <strong>{baseline.triplets.f1.toFixed(3)}</strong></td>
                        <td>{proposed.triplets.precision.toFixed(3)} / {proposed.triplets.recall.toFixed(3)} / <strong className="metric-win">{proposed.triplets.f1.toFixed(3)}</strong></td>
                        <td className="metric-win">+{(proposed.triplets.f1 - baseline.triplets.f1).toFixed(3)}</td>
                      </tr>
                      <tr>
                        <td><strong>Macro Overall F1-Score</strong></td>
                        <td><strong>{baseline.overall_f1.toFixed(4)}</strong></td>
                        <td><strong className="metric-win">{proposed.overall_f1.toFixed(4)}</strong></td>
                        <td className="metric-win">+{(proposed.overall_f1 - baseline.overall_f1).toFixed(4)}</td>
                      </tr>
                      <tr>
                        <td><strong>Code Syntax Pass Rate (ast.parse)</strong></td>
                        <td>{(baseline.code_syntax_pass_rate * 100).toFixed(1)}%</td>
                        <td><strong className="metric-win">{(proposed.code_syntax_pass_rate * 100).toFixed(1)}%</strong></td>
                        <td className="metric-win">+{((proposed.code_syntax_pass_rate - baseline.code_syntax_pass_rate) * 100).toFixed(1)}%</td>
                      </tr>
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <p className="nlp-empty-note">Loading live benchmark metrics from results/metrics.json...</p>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
