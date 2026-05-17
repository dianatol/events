
const fs = require('fs');                 
const path = require('path');             
const readline = require('readline');     
const EventEmitter = require('events');   

const args = process.argv.slice(2);
if (args.length < 1) {
  console.error('Использование: node game.js <logfile>');
  process.exit(1);
}

const logfile = path.resolve(process.cwd(), args[0]);

function loadLog(file) {
  if (!fs.existsSync(file)) return [];
  try {
    const s = fs.readFileSync(file, 'utf8').trim();
    if (!s) return [];
    const parsed = JSON.parse(s);
    if (Array.isArray(parsed)) return parsed;
    return [];
  } catch (err) {
    console.warn('Не удалось прочитать или разобрать лог-файл — начинаем с пустого лога.');
    return [];
  }
}
function saveLog(file, log) {
  try {
    fs.writeFileSync(file, JSON.stringify(log, null, 2), 'utf8');
  } catch (err) {
    console.error('Ошибка при сохранении лога:', err.message);
  }
}

const log = loadLog(logfile);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
  prompt: 'Введите 1 (Орёл) или 2 (Решка). q - выход: '
});

class GameEmitter extends EventEmitter {}
const emitter = new GameEmitter();

let currentCoin = null;

function newRound() {
  currentCoin = Math.random() < 0.5 ? 1 : 2;
}

emitter.on('start', () => {
  console.log('Игра "Орёл или решка"');
  console.log('Чтобы выйти, введите q и нажмите Enter.');
  newRound();
  rl.prompt();
});

emitter.on('guess', (guess) => {
  if (guess === null) {
    emitter.emit('quit');
    return;
  }

  const win = guess === currentCoin;

  const entry = {
    time: new Date().toISOString(), 
    guess: guess,                   
    coin: currentCoin,              
    win: win                        
  };

  log.push(entry);
  saveLog(logfile, log);

  if (win) {
    console.log('Вы угадали! 🎉');
  } else {
    console.log(`Не угадали. Было: ${currentCoin}`);
  }

  newRound();
  rl.prompt();
});

emitter.on('quit', () => {
  saveLog(logfile, log);
  console.log('До свидания! Результаты сохранены в', logfile);
  rl.close();
  process.exit(0);
});

rl.on('line', (line) => {
  const s = line.trim().toLowerCase();

  if (s === 'q' || s === 'quit' || s === 'exit') {
    emitter.emit('guess', null);
    return;
  }

  if (s === '1' || s === '2') {
    emitter.emit('guess', Number(s));
    return;
  }

  console.log('Неправильный ввод. Введите 1, 2 или q для выхода.');
  rl.prompt();
});

process.on('SIGINT', () => {
  console.log('\nПрерывание (SIGINT). Выход...');
  emitter.emit('quit');
});

emitter.emit('start');
