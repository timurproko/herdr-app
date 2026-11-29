// Independent entries retain every case within the unchanged 180s CI limit.
import {updateSkipCases} from './support/trello-update-skip.mjs';
updateSkipCases(['launcher conflict','runtime conflict','busy lock','late refusal']);
