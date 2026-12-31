/* Six new outfits for the stickman, drawn the same way as his others, and which look wears what. */
{
  const k = (d, f, w = 1.8) => `<path d="${d}" fill="${f}" stroke="#1d1511" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const l = (d, c = '#1d1511', w = 1.8) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const o = (x, y, r, f, w = 1.8) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" stroke="#1d1511" stroke-width="${w}"/>`, dot = (x, y, r, f) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}"/>`;
  const slick = k('M-11-3Q-12-15 0-14Q12-15 11-5Q3-11-4-8Q-9-7-11-3Z', '#1d1511', 1), bow = f => k('M0 3L-6-1V7ZM0 3L6-1V7Z', f, 1.5);
  const coupe = k('M-9 3H9Q8 12 0 12Q-8 12-9 3Z', '#f7d774', 1.5) + l('M0 12V21M-5 21H5') + dot(-3, 7, 1, '#fff') + dot(3, 6, 1, '#fff');
  Object.assign(WEAR, {
    host: { arm: '#fffaf0', leg: '#17141c', hat: slick, body: k('M-7 1Q0-3 7 1L8 32H-8Z', '#fffaf0') + k('M-3 1H4L1 18Z', '#e9e2d0', 1) + bow('#17141c') + dot(-5, 10, 2, '#c9361f'), hand: coupe, act: 'toast' },
    flapper: { arm: '#f3c7ab', leg: '#f3c7ab', hat: k('M-12 6Q-15-15 0-15Q14-15 11-4Q4-10-5-7Q-6 2-12 6Z', '#1d1511', 1) + l('M-12-6Q0-13 11-7', '#f4d38a', 3) + k('M-8-9Q-22-26-10-36Q-3-24-6-10Z', '#fff', 1.4), face: l('M3 5Q6 8 9 4', '#d11f4a', 2.4), body: k('M-6 1Q0-2 6 1L8 28L11 40H-11L-8 28Z', '#1f8f88') + l('M-9 28H9', '#f4d38a', 2.6) + l('M-9 31V40M-5 31V41M0 31V42M5 31V41M9 31V40', '#f4d38a', 1.6) + l('M-4 2Q0 22 4 2', '#fff', 1.6), act: 'disco' },
    boater: { arm: '#fffaf0', leg: '#fffaf0', hat: k('M-17-8H17V-11H-17ZM-10-11V-19H10V-11Z', '#f0dca0') + l('M-10-13H10', '#23538f', 3), body: k('M-7 1Q0-3 7 1L8 33H-8Z', '#fffaf0') + l('M-5 3V32M-1 3V32M3 3V32M7 4V32', '#23538f', 2) + bow('#c9361f'), hand: l('M0-26V38', '#1d1511', 4.4) + l('M0-26V38', '#c98d4b', 2.2) + k('M-5 36H5L4 58Q0 62-4 58Z', '#c98d4b'), act: 'point' },
    postman: { arm: '#33507a', leg: '#23324a', hat: k('M-11-7V-15Q0-20 11-15V-7Z', '#33507a') + k('M-3-7Q10-10 16-4Q8-4-1-5Z', '#17141c', 1.2) + dot(2, -13, 2.2, '#f4d38a'), body: k('M-7 1Q0-3 7 1L8 32H-8Z', '#33507a') + dot(3, 8, 1.4, '#f4d38a') + dot(3, 15, 1.4, '#f4d38a') + l('M-6 2L8 22', '#8b5a2b', 2.6) + k('M3 20H15V32H3Z', '#8b5a2b'), hand: k('M-12 1H12V17H-12Z', '#fffaf0') + l('M-12 1L0 10L12 1', '#1d1511', 1.4) + dot(0, 10, 2.8, '#c9361f'), act: 'wave' },
    leader: { arm: '#fffaf0', leg: '#17141c', hat: slick, body: k('M-7 1Q0-3 7 1L8 32H-8Z', '#fffaf0') + bow('#c9361f') + k('M-5 3L-1 20L-6 14ZM5 3L1 20L6 14Z', '#17141c', 1), hand: l('M0-2V26', '#1d1511', 3.6) + l('M0-2V26', '#fff', 1.6), act: 'jacks' },
    waiter: { arm: '#17141c', leg: '#17141c', hat: slick, face: l('M1 3Q5 0 6 3Q8 0 11 3', '#1d1511', 2), body: k('M-7 1Q0-3 7 1L7 27H-7Z', '#17141c') + k('M-3 1H4L2 22H-1Z', '#fffaf0', 0) + bow('#fffaf0') + k('M-8 26H8L9 44H-9Z', '#fffaf0'), hand: '<g transform="rotate(180)">' + k('M-20-4H20L16 0H-16Z', '#dfe7ee') + `<g transform="translate(-10 -25)">${coupe}</g><g transform="translate(10 -25)">${coupe}</g></g>`, act: 'umbrella' },
  });
  delete WEAR.waiter.float;
  Object.assign(RAIL, { 'look-1': ['tails', 'flapper', 'host'], 'look-2': ['boater', 'host'], 'look-3': ['postman', 'tails'], 'look-4': ['usher', 'host'], 'look-5': ['leader', 'flapper'], 'look-6': ['waiter', 'flapper'] });
}
