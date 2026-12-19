import { createRoot } from 'react-dom/client';
import App from './App.tsx';
import './index.css';
import 'virtual:scorm-theme';

createRoot(document.getElementById('root')!).render(<App />);
