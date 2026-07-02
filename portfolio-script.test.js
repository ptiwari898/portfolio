const fs = require('fs');
const path = require('path');

describe('Typing Effect', () => {
  let typingText;

  beforeEach(() => {
    // Setup DOM
    document.body.innerHTML = `
      <div id="typingText"></div>
    `;

    // Mock IntersectionObserver
    global.IntersectionObserver = class {
      constructor() {}
      observe() {}
      unobserve() {}
      disconnect() {}
    };

    // Create an isolated context for each test to avoid variable collision
    jest.resetModules();
    jest.useFakeTimers();

    // We need to run the script using eval
    const scriptPath = path.resolve(__dirname, './portfolio-script.js');
    const scriptCode = fs.readFileSync(scriptPath, 'utf8');

    // Eval in the current context
    eval(scriptCode);

    typingText = document.getElementById('typingText');
  });

  afterEach(() => {
    jest.clearAllTimers();
    document.body.innerHTML = '';
  });

  test('should initialize and type the first phrase', () => {
    expect(typingText.textContent).toBe('');

    // The script starts with setTimeout(type, 1000)
    jest.advanceTimersByTime(1000);
    expect(typingText.textContent).toBe('W');

    // Fast forward to type 'Web Developer' (13 characters)
    jest.advanceTimersByTime(100 * 12);
    expect(typingText.textContent).toBe('Web Developer');
  });

  test('should pause and delete phrase', () => {
    jest.advanceTimersByTime(1000); // W
    jest.advanceTimersByTime(100 * 12); // Web Developer

    // Check that it pauses at the end (typingSpeed = 2000)
    // Wait just before the next type execution
    jest.advanceTimersByTime(1999);
    expect(typingText.textContent).toBe('Web Developer');

    // 2000ms elapsed -> executes type -> deletes one char -> 'Web Develope'
    jest.advanceTimersByTime(1);
    expect(typingText.textContent).toBe('Web Develope');

    // Delete the rest (12 chars at 50ms each)
    jest.advanceTimersByTime(50 * 12);
    expect(typingText.textContent).toBe('');
  });

  test('should move to the next phrase after deleting', () => {
    // Type 'Web Developer'
    jest.advanceTimersByTime(1000 + 100 * 12);
    expect(typingText.textContent).toBe('Web Developer');

    // Delete 'Web Developer'
    jest.advanceTimersByTime(2000 + 50 * 13);
    expect(typingText.textContent).toBe('');

    // Next phrase starts after 500ms delay -> 'CS Educator'
    // First char takes 500ms to appear after deletion
    jest.advanceTimersByTime(500);
    expect(typingText.textContent).toBe('C');

    jest.advanceTimersByTime(100);
    expect(typingText.textContent).toBe('CS');
  });

  test('should loop through phrases', () => {
    // We have 5 phrases:
    // 'Web Developer', 'CS Educator', 'Assistant Professor', 'Frontend Expert', 'React Specialist'

    // Let's just verify we can reach the second and third phrase

    // Phase 1: Web Developer -> deleted
    jest.advanceTimersByTime(1000 + 100 * 12); // typed
    jest.advanceTimersByTime(2000 + 50 * 13); // deleted

    // Phase 2: CS Educator -> deleted
    jest.advanceTimersByTime(500 + 100 * 10); // typed 'CS Educator' (11 chars)
    expect(typingText.textContent).toBe('CS Educator');
    jest.advanceTimersByTime(2000 + 50 * 11); // deleted
    expect(typingText.textContent).toBe('');

    // Phase 3: Assistant Professor
    jest.advanceTimersByTime(500 + 100 * 18); // typed 'Assistant Professor' (19 chars)
    expect(typingText.textContent).toBe('Assistant Professor');
  });

  test('should handle missing typingText element gracefully', () => {
    // Remove element
    document.body.innerHTML = '';

    // Re-evaluate script
    const scriptPath = path.resolve(__dirname, './portfolio-script.js');
    const scriptCode = fs.readFileSync(scriptPath, 'utf8');

    // Shouldn't throw error
    expect(() => {
      eval(scriptCode);
    }).not.toThrow();
  });
});
