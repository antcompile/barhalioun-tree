import { startApp } from './boot';
import { gasAvailable } from './data/gasAdapter';
import { unlockThenStart } from './gate/Gate';

if (gasAvailable()) startApp();
else unlockThenStart();
