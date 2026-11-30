const { resetData } = require('./data/store');
require('dotenv').config();

const scenarios = [
  {
    title: 'The Tortoise and the Hare',
    storyTitle: 'The Tortoise and the Hare',
    difficulty: 'Beginner',
    concepts: ['loops', 'variables'],
    context: 'Aesop\'s Fables: A proud Hare challenges a slow Tortoise to a race. The Hare sleeps while the Tortoise crawls step-by-step.',
    storyText: 'In a lush green forest, a proud Hare laughed at a slow-moving Tortoise. Challenged to a race, the Hare dashed ahead, leaving the Tortoise far behind. Confident of his massive lead, the Hare decided to take a nap under a shady oak tree. Meanwhile, the Tortoise crawled steadily, step-by-step, never pausing, until he passed the sleeping Hare and crossed the finish line to win the race.',
    visualPrompt: 'A race track in a green meadow. A fast hare is sleeping under a shady oak tree, while a slow but steady tortoise continues stepping forward toward a red checkered finish line.',
    pythonConcept: 'Loops (while loop vs. for loop) & Variables (Speed, Position)',
    objectives: [
      'Understand loops as repeated progress',
      'Model state using position variables',
      'Use conditional checks to break out or pause loops'
    ],
    sampleReasoning: 'Tortoise movement is a continuous loop adding speed to position. Hare sleeping breaks his running loop.',
    effectivenessScore: 98,
    mcqList: [
      {
        question: 'In Python terms, the Tortoise\'s continuous step-by-step advance towards the finish line is best represented by which construct?',
        options: [
          'A conditional "if" check',
          'A repeating loop that increments a position variable (e.g. position += 1)',
          'A single function return statement',
          'A string variable naming the forest'
        ],
        correctIndex: 1,
        explanation: 'The Tortoise\'s movement is a repeating action that continues until a condition (reaching the finish line) is met. This translates directly to a loop structure incrementing a state variable.'
      },
      {
        question: 'The Hare runs fast but sleeps. What Python statement can model the Hare\'s sudden pause or exit from his running loop?',
        options: [
          'continue',
          'return',
          'break',
          'pass'
        ],
        correctIndex: 2,
        explanation: 'In Python, a "break" statement is used to immediately exit or interrupt a loop. The Hare sleeping represents a conditional interruption (break) of his running loop.'
      }
    ],
    codeSnippet: `# The Tortoise and the Hare Race Simulation
tortoise_position = 0
hare_position = 0
finish_line = 10

tortoise_speed = 1
hare_speed = 3

print("Race starts!")

# Simulate ticks of time
for tick in range(1, 11):
    # Tortoise keeps moving steadily
    tortoise_position += tortoise_speed
    
    # Hare moves unless he takes a nap
    if tick == 3:
        print(f"Tick {tick}: Hare falls asleep!")
    
    if tick < 3:
        hare_position += hare_speed
    else:
        # Hare is asleep (break/paused movement)
        pass
        
    print(f"Tick {tick} -> Tortoise Position: {tortoise_position}, Hare Position: {hare_position}")
    
    if tortoise_position >= finish_line:
        print("Tortoise crosses the finish line!")
        break
    if hare_position >= finish_line:
        print("Hare crosses the finish line!")
        break

if tortoise_position > hare_position:
    print("Tortoise wins!")
elif hare_position > tortoise_position:
    print("Hare wins!")
else:
    print("It's a tie!")
`
  },
  {
    title: 'The Monkey and the Crocodile',
    storyTitle: 'The Monkey and the Crocodile',
    difficulty: 'Explorer',
    concepts: ['conditionals', 'boolean-logic'],
    context: 'Panchatantra: A clever Monkey on a rose-apple tree outwits a Crocodile who tries to take him mid-river for his heart.',
    storyText: 'A clever Monkey lived on a sweet rose-apple tree by a riverbank. He became close friends with a Crocodile and shared sweet apples. However, the Crocodile\'s wife desired to eat the Monkey\'s sweet heart. The Crocodile reluctantly agreed and lured the Monkey onto his back to cross the river. Mid-river, the Crocodile revealed his true intent. The Monkey quickly lied, saying he left his heart back on the tree, and requested they return. Once back, the Monkey scrambled up to safety and declared the friendship over.',
    visualPrompt: 'A bright blue river next to a lush rose-apple tree. A monkey is high up in the green leaves throwing red apples, while a large green crocodile floats in the water looking up.',
    pythonConcept: 'Conditionals (if / else) & Boolean Logic (True / False)',
    objectives: [
      'Compare different states using comparison operators',
      'Branch logic paths based on boolean values',
      'Use nested conditionals to handle layered situations'
    ],
    sampleReasoning: 'If monkey is on the tree, he is safe. If he is on the crocodile back, safety depends on deception.',
    effectivenessScore: 95,
    mcqList: [
      {
        question: 'Which variable type and state check best determines the Crocodile\'s strategy based on whether the Monkey is on his tree or on his back in the river?',
        options: [
          'A string variable indicating the Monkey\'s location, checked with an "if-else" conditional statement',
          'A while loop running indefinitely',
          'A function that returns the total count of sweet apples eaten',
          'A list containing multiple crocodile species'
        ],
        correctIndex: 0,
        explanation: 'The decision logic ("If the monkey is on the tree, he is safe. Else if he is on my back in the river, I can attempt to take him") depends on checking a state variable (location) using conditional branches ("if/elif/else").'
      },
      {
        question: 'What is the truth value of the check "if monkey_on_tree:" when the Monkey is on the Crocodile\'s back?',
        options: [
          'True',
          'False',
          'None',
          'Error'
        ],
        correctIndex: 1,
        explanation: 'When the Monkey is on the Crocodile\'s back, the condition "monkey_on_tree" is False, causing the execution flow to branch into the "else" block.'
      }
    ],
    codeSnippet: `# The Monkey and the Crocodile Logic
monkey_location = "Back of Crocodile" # Can be "Tree" or "Back of Crocodile"
crocodile_reveals_truth = True

print(f"Monkey is currently at: {monkey_location}")

if monkey_location == "Tree":
    print("Monkey is safe high up on the branches!")
    monkey_safe = True
else:
    # Monkey is on the crocodile's back in the water
    print("Monkey is in danger in the middle of the river!")
    
    if crocodile_reveals_truth:
        print("Monkey: 'Oh! I left my heart on the tree! Let\'s go back and get it.'")
        # Crocodile believes the monkey
        monkey_location = "Tree"
        print("Crocodile swims back. Monkey jumps onto the tree.")
        monkey_safe = True
    else:
        print("Crocodile takes the monkey away.")
        monkey_safe = False

print(f"Safety Status: Safe = {monkey_safe}")
`
  },
  {
    title: 'The Golden Goose',
    storyTitle: 'The Golden Goose',
    difficulty: 'Builder',
    concepts: ['functions', 'state-mutation'],
    context: 'Jataka Tales / Aesop: A greedy farmer kills his magical goose which lays one golden egg daily, trying to extract all gold at once.',
    storyText: 'A poor farmer owned a wonderful Goose that laid a single golden egg every single day. This made the farmer comfortable, but he grew greedy. He thought that if he killed the Goose, he could get all the gold inside her body at once. So, he killed the Goose, only to find she was just like any other ordinary goose inside. Now, he had neither the Goose nor any more golden eggs.',
    visualPrompt: 'A golden-feathered goose standing proudly inside a farmyard. Beside it is a single, glowing golden egg, while a greedy farmer holds shears, contemplating his next move.',
    pythonConcept: 'Functions & Return Values vs. Infinite Resource Errors',
    objectives: [
      'Define functions that encapsulate a reusable action',
      'Use return statements to pass values back from functions',
      'Understand how modifying global state affects function outputs'
    ],
    sampleReasoning: 'lay_golden_egg() is a function returning 1 egg. If we kill the goose, goose_alive state is mutated to False.',
    effectivenessScore: 94,
    mcqList: [
      {
        question: 'What does calling lay_golden_egg() once represent in Python, and what does it return?',
        options: [
          'A loop statement returning a list of all eggs that will ever be laid',
          'A function execution that returns a single golden egg value (e.g. 1) and advances the daily state',
          'An infinite variable declaration that destroys the goose',
          'A class definition for farm animals'
        ],
        correctIndex: 1,
        explanation: 'A function encapsulates a specific task. Calling "lay_golden_egg()" executes a single action that returns one value (the egg) per step. Running it repeatedly in a single step to force multiple returns violates the logic unless state is preserved.'
      },
      {
        question: 'What happens to the Goose\'s state (goose_alive) when the farmer\'s greedy logic executes?',
        options: [
          'It becomes False, permanently disabling future lay_golden_egg() calls',
          'It loops indefinitely to generate double the gold',
          'It raises a syntax error automatically',
          'It multiplies the golden eggs laid by ten'
        ],
        correctIndex: 0,
        explanation: 'Killing the goose sets "goose_alive = False". Any subsequent function call will return 0, representing the permanent destruction of the resource.'
      }
    ],
    codeSnippet: `# The Golden Goose Simulation
goose_alive = True
total_gold_eggs = 0

def lay_golden_egg():
    global goose_alive, total_gold_eggs
    if goose_alive:
        total_gold_eggs += 1
        return 1
    else:
        print("Error: The goose is dead. No eggs can be laid.")
        return 0

# Day 1: Normal execution
egg_today = lay_golden_egg()
print(f"Day 1: Goose laid {egg_today} golden egg. Total: {total_gold_eggs}")

# Farmer gets greedy and decides to kill the goose (setting state to dead)
print("Farmer: 'Let me get all the gold at once!' -> Kills the Goose.")
goose_alive = False

# Day 2: Attempting to get another egg
egg_today_after_greed = lay_golden_egg()
print(f"Day 2: Goose laid {egg_today_after_greed} golden eggs. Total: {total_gold_eggs}")
`
  },
  {
    title: 'The Crow and the Pitcher',
    storyTitle: 'The Crow and the Pitcher',
    difficulty: 'Explorer',
    concepts: ['lists', 'list-operations'],
    context: 'Aesop\'s Fables: A thirsty Crow drops pebbles one-by-one into a pitcher to raise the water level until he can drink.',
    storyText: 'A thirsty Crow found a pitcher with water, but it was too low for him to reach. He tried to tip it over, but it was too heavy. Looking around, he saw pebbles on the ground. He began dropping them into the pitcher one by one. With each pebble, the water level rose slightly. Eventually, the water rose high enough, and the Crow was able to drink and save his life.',
    visualPrompt: 'A tall clay pitcher with a narrow neck, containing a tiny bit of water at the very bottom. A black crow sits on the rim, dropping small gray pebbles into the neck one by one.',
    pythonConcept: 'Lists / Arrays (pebbles = []) & List Operations (append(), len())',
    objectives: [
      'Initialize lists as empty containers',
      'Use append() to insert items dynamically into a list',
      'Inspect list size using the built-in len() function'
    ],
    sampleReasoning: 'Crow dropping pebbles adds items to a list of pebbles. Water level increases proportionally to the length of the list.',
    effectivenessScore: 92,
    mcqList: [
      {
        question: 'How would you add a pebble to the pitcher\'s list of pebbles in Python?',
        options: [
          'pebbles.remove(1)',
          'pebbles.append("pebble")',
          'pebbles.pop()',
          'pebbles = "pebble"'
        ],
        correctIndex: 1,
        explanation: 'The "append()" method adds an element to the end of a list, simulating the action of dropping a pebble into the container.'
      },
      {
        question: 'What Python function allows the crow to check the total count of pebbles inside the list?',
        options: [
          'count(pebbles)',
          'pebbles.size()',
          'len(pebbles)',
          'pebbles.sum()'
        ],
        correctIndex: 2,
        explanation: 'In Python, the built-in "len()" function returns the number of items in a list or collection.'
      }
    ],
    codeSnippet: `# The Crow and the Pitcher Simulation
pebbles_in_pitcher = []
water_level = 2.0  # Starting height in cm
reach_threshold = 5.0  # Level needed to drink

print(f"Initial water level: {water_level} cm")
print(f"Goal level to reach: {reach_threshold} cm")

# Crow drops pebbles until water level is high enough
while water_level < reach_threshold:
    # Add a pebble to the list
    pebbles_in_pitcher.append("pebble")
    
    # Each pebble increases water level by 0.5 cm
    water_level += 0.5
    
    print(f"Dropped pebble {len(pebbles_in_pitcher)}: Water level rises to {water_level} cm")

print("Success! The crow can now drink.")
print(f"Total pebbles dropped: {len(pebbles_in_pitcher)}")
`
  }
];

const roadmap = require('./data/roadmap');

async function run() {
  await resetData(scenarios);
  console.log(`Seeded ${scenarios.length} PyBe folklore scenarios`);
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
