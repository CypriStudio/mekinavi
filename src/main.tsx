/** ブラウザーでReactアプリを起動する。 */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import './index.css';
import './styles/module-workflows.css';

const root = document.getElementById('root');
if (!root) throw new Error('アプリの表示先が見つかりません。');
createRoot(root).render(<StrictMode><App /></StrictMode>);
