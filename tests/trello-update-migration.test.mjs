import {updateSkipCases} from './support/trello-update-skip.mjs';
if(process.platform==='win32')updateSkipCases(['inherited','broad','deny']);
else console.log('SKIP: real Windows full-update ACL migration');
