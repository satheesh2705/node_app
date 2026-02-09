import { EventEmitter } from 'events';

class MyEmitter extends EventEmitter {}

export const emitter = new MyEmitter();

emitter.on('sendPush', (user) => {
    console.log("=================================");
    console.log('User created:', user);
    console.log("=================================");
});