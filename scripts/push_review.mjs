// Publish committed work without pushing main or moving the local main pointer.
import { execFileSync } from 'node:child_process';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const run = (...args) => execFileSync('git', args, { stdio: 'inherit' });
let branch = git('branch', '--show-current');
if (!branch || git('status', '--porcelain')) {
  throw new Error('Switch to a branch and commit your intended changes before publishing.');
}
run('fetch', 'origin', 'main');
if (git('rev-list', '--count', 'origin/main..HEAD') === '0') {
  throw new Error('No new commits to review against origin/main.');
}
if (branch === 'main') {
  branch = 'review/' + git('rev-parse', '--short=12', 'HEAD');
  run('switch', '-c', branch);
}
run('push', '--set-upstream', 'origin', 'HEAD:refs/heads/' + branch);
