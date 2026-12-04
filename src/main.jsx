import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { AppRoutes } from './routes/AppRoutes';
import { demoWorkspaceBase, inDemoWorkspace } from './utils/routes';
import './styles.css';
import './styles/product.css';
import './styles/workspaces.css';
import './styles/innovation.css';
import './styles/video-learning.css';
import './styles/saas-marketing.css';
import './styles/motion.css';

createRoot(document.getElementById('root')).render(<BrowserRouter basename={inDemoWorkspace() ? demoWorkspaceBase : undefined}><AppProvider><AppRoutes/></AppProvider></BrowserRouter>);
