const express = require('express');
const fs = require('fs');
const fsPromises = require('fs/promises');
const path = require('path');
const { spawn } = require('child_process');
const store = require('../data/store');

const router = express.Router();

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const METRICS_PATH = path.join(REPO_ROOT, 'results', 'metrics.json');

function resolvePythonBin() {
  if (process.env.PYTHON_BIN) return process.env.PYTHON_BIN;
  const venvPython = path.join(REPO_ROOT, '.venv', 'bin', 'python');
  if (fs.existsSync(venvPython)) return venvPython;
  return 'python3';
}

function runNlpCli(payload) {
  return new Promise((resolve, reject) => {
    const pythonBin = resolvePythonBin();
    const child = spawn(pythonBin, ['-m', 'nlp_pipeline.cli'], {
      cwd: REPO_ROOT,
      env: { ...process.env }
    });

    let stdout = '';
    let stderr = '';

    child.stdout.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', (err) => {
      reject(new Error(`Failed to launch Python NLP pipeline (${pythonBin}): ${err.message}`));
    });

    child.on('close', (code) => {
      if (code !== 0) {
        return reject(new Error(stderr.trim() || `Python NLP pipeline exited with code ${code}`));
      }
      try {
        resolve(JSON.parse(stdout));
      } catch (parseErr) {
        reject(new Error(`Invalid JSON from NLP pipeline: ${parseErr.message}`));
      }
    });

    child.stdin.write(JSON.stringify(payload));
    child.stdin.end();
  });
}

router.get('/metrics', async (_req, res, next) => {
  try {
    if (fs.existsSync(METRICS_PATH)) {
      const raw = await fsPromises.readFile(METRICS_PATH, 'utf8');
      return res.json(JSON.parse(raw));
    }
    const metrics = await runNlpCli({ action: 'metrics' });
    return res.json(metrics);
  } catch (error) {
    return next(error);
  }
});

router.post('/analyze', async (req, res, next) => {
  try {
    const { storyText } = req.body || {};
    if (!storyText || !storyText.trim()) {
      return res.status(400).json({ message: 'storyText is required' });
    }
    const result = await runNlpCli({ action: 'analyze', storyText });
    return res.json(result);
  } catch (error) {
    return next(error);
  }
});

router.post('/generate', async (req, res, next) => {
  try {
    const { title, storyText, topic } = req.body || {};
    if (!storyText || !storyText.trim()) {
      return res.status(400).json({ message: 'storyText is required' });
    }
    const result = await runNlpCli({
      action: 'generate',
      title: title || '',
      storyText,
      topic: topic || 'Loops'
    });

    // Persist generated scenario so existing sessions & analytics endpoints bind cleanly
    const savedScenario = await store.addScenario(result.scenario);
    return res.status(201).json({
      scenario: savedScenario,
      nlpAnalysis: result.nlpAnalysis
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
