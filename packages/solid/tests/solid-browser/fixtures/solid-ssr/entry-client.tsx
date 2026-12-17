import { hydrate } from '@solidjs/web';
import { App } from './App';
import '../shared/styles.css';

hydrate(() => <App />, document.getElementById('app')!);
