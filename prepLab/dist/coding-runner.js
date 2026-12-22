import { createCompileClient } from './cpp-runtime/compile-client.js';

let compileClient;
let runnerLog = '';

function client() {
  compileClient ??= createCompileClient({
    hostWrite(text) {
      runnerLog = (runnerLog + String(text)).slice(-8000);
    },
  });
  return compileClient;
}

function normalized(value) {
  return String(value ?? '').replace(/\r\n/g, '\n').trimEnd();
}

export async function executeWasmCode(language, source, cases, { onProgress = () => {} } = {}) {
  const runner = client();
  const results = [];
  runnerLog = '';
  for (let index = 0; index < cases.length; index += 1) {
    const item = cases[index];
    const started = performance.now();
    try {
      const result = await runner.run(source, {
        input: language === 'c' ? 'main.c' : 'main.cpp',
        language,
        stdin: item.input || '',
        onProgress: (stage, download) => onProgress(stage, download, index, cases.length),
      });
      const stdout = String(result.stdout || '').slice(0, 800);
      const runtimeError = result.trap || result.exitCode !== 0;
      results.push({
        label: item.label || '測資',
        passed: item.expected ? (!runtimeError && normalized(stdout) === normalized(item.expected)) : null,
        status: runtimeError ? (result.trap ? '執行錯誤' : `程式結束代碼 ${result.exitCode}`) : '執行完成',
        stdout,
        expected: String(item.expected || '').slice(0, 800),
        stderr: String(result.trap || '').slice(0, 800),
        compileOutput: '',
        time: ((performance.now() - started) / 1000).toFixed(3),
        memory: null,
      });
    } catch (error) {
      const compileOutput = String(error.rawLog || runnerLog || error.message || '編譯或執行失敗').slice(-1200);
      const timedOut = error.name === 'RunTimeoutError';
      results.push({
        label: item.label || '測資',
        passed: item.expected ? false : null,
        status: timedOut ? '逾時停止' : error.name === 'CompileError' ? '編譯錯誤' : '執行環境錯誤',
        stdout: '',
        expected: String(item.expected || '').slice(0, 800),
        stderr: timedOut ? error.message : compileOutput,
        compileOutput: timedOut ? '' : compileOutput,
        time: null,
        memory: null,
      });
    }
  }
  return results;
}
