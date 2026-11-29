import {updateSkipCases} from './support/trello-update-skip.mjs';
if(process.platform==='win32')updateSkipCases(['junction','hardlink','unsafe chain']);
else console.log('SKIP: real Windows full-update unsafe path ACLs');
