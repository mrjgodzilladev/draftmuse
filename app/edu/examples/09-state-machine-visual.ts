/**
 * Example 9 - a state machine as data, rendered as a table and as Mermaid.
 * Run: node edu/examples/09-state-machine-visual.ts
 */
type Transition = { from: string; event: string; to: string; actors: string[] };
const portalAccess = {
  initial: 'issued',
  states: ['issued', 'active', 'revoked', 'expired'],
  transitions: [
    { from: 'issued', event: 'activate', to: 'active', actors: ['client', 'system'] },
    { from: 'active', event: 'revoke', to: 'revoked', actors: ['artist-owner', 'client'] },
    { from: 'active', event: 'expire', to: 'expired', actors: ['system'] }
  ] as Transition[]
};

function toMermaid(m: typeof portalAccess): string {
  const lines = ['stateDiagram-v2', `  [*] --> ${m.initial}`];
  for (const t of m.transitions) lines.push(`  ${t.from} --> ${t.to}: ${t.event}`);
  for (const s of ['revoked', 'expired']) lines.push(`  ${s} --> [*]`);
  return lines.join('\n');
}

console.log(toMermaid(portalAccess));
for (const t of portalAccess.transitions) {
  console.log(`${t.from.padEnd(8)} --${t.event}--> ${t.to.padEnd(8)} actors=${t.actors.join(',')}`);
}
