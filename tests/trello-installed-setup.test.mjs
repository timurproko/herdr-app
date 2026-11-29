// Keep installed account/board lifecycle within the unchanged 180s CI limit.
import {installedSetup} from './support/trello-installed-setup.mjs';
await installedSetup('account');
