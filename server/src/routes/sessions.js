const express = require('express');
const store = require('../data/store');
const engine = require('../services/learningEngine');

const router = express.Router();

router.get('/', async (_req, res, next) => {
  try {
    const sessions = await store.listSessions();
    res.json(sessions.slice(0, 30));
  } catch (error) {
    next(error);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const scenario = await store.getScenario(req.body.scenarioId);
    if (!scenario) return res.status(404).json({ message: 'Scenario not found' });

    const reasoning = req.body.reasoning || `Completed folklore study: ${scenario.title}`;
    
    // Create abstraction map based on the folklore concepts
    const abstractionMap = scenario.concepts ? scenario.concepts.map(concept => ({
      pattern: `Folklore Story: ${scenario.title}`,
      pythonConcept: concept,
      explanation: scenario.pythonConcept || `Practiced ${concept} through folklore.`
    })) : engine.mapReasoning(reasoning);

    const generatedCode = req.body.userCode || scenario.codeSnippet || engine.generateCode(scenario, abstractionMap);
    
    const promptScore = req.body.mcqScore !== undefined ? req.body.mcqScore : 85;
    const promptFeedback = req.body.mcqFeedback || ['Excellent work matching folklore to Python code structures.'];
    const misconceptions = req.body.misconceptions || [];
    
    // Signals of mastery
    const mastery = [...(scenario.concepts || [])];
    if (req.body.mcqCompleted) {
      mastery.push('MCQ Answered');
    }
    if (req.body.codeRun) {
      mastery.push('Code Sandbox Run');
    }

    const session = await store.addSession({
      learnerName: req.body.learnerName || 'Guest learner',
      scenario: scenario._id,
      reasoning,
      promptText: req.body.promptText || '',
      abstractionMap,
      generatedCode,
      codeExplanation: scenario.pythonConcept || engine.explainCode(abstractionMap),
      promptScore,
      promptFeedback,
      reflection: req.body.reflection || 'Learned Python concept from folklore story.',
      misconceptions,
      masterySignals: mastery
    });
    res.status(201).json(session);
  } catch (error) {
    next(error);
  }
});

module.exports = router;
