import './polyfills';
import { createRoot } from 'react-dom/client';
import App from '../App';
import { configureContainerStorage } from '../h5/channel';
import { configureSaveDatabase } from '../game/save-storage';
import { initializeStorage, xhsSaveAdapter } from './storage';
import '../styles.css';
import '../prototype.css';
import './container.css';

for (const event of ['contextmenu', 'selectstart', 'dragstart']) {
 document.addEventListener(event, (action) => {
  if (action.target instanceof Element && action.target.closest('input, textarea, [contenteditable]')) return;
  action.preventDefault();
 });
}

const root = document.getElementById('root')!;
const startupStatus = document.getElementById('startup-status')!;
const retry = document.getElementById('startup-retry')!;

async function start() {
 retry.hidden = true;
 startupStatus.textContent = '正在打开医馆…';
 try {
  configureContainerStorage(await initializeStorage());
  configureSaveDatabase(xhsSaveAdapter);
  createRoot(root).render(<App />);
 } catch (error) {
  startupStatus.textContent = error instanceof Error ? error.message : '未能确认原存档，请重试。';
  retry.hidden = false;
 }
}
retry.addEventListener('click', () => void start());
void start();
