// A "roda": 10 agentes, cada um olha uma coisa e dá um voto.
// Alguns têm poder de VETO: se reprovarem, o token está fora não importa o resto.
import { metrics } from './tracker.js';

const fmt = (n, d = 1) => Number(n).toFixed(d);

export function runAgents(token, cfg) {
  const m = metrics(token);
  const agents = [
    {
      id: 'dev_segura', label: 'Dev não vendeu', veto: true,
      vote: m.devSoldPct === 0,
      why: m.devSoldPct === 0 ? 'dev não vendeu nada' : `dev já vendeu ${fmt(m.devSoldPct)}% do que tinha`,
    },
    {
      id: 'dev_pequeno', label: 'Dev com pouco', veto: false,
      vote: m.devPct <= cfg.MAX_DEV_SUPPLY_PCT,
      why: `dev tem ${fmt(m.devPct)}% do suprimento (máx ${cfg.MAX_DEV_SUPPLY_PCT}%)`,
    },
    {
      id: 'concentracao', label: 'Sem baleias', veto: true,
      vote: m.top10Pct <= cfg.MAX_TOP10_PCT,
      why: `10 maiores carteiras têm ${fmt(m.top10Pct)}% (máx ${cfg.MAX_TOP10_PCT}%)`,
    },
    {
      id: 'snipers', label: 'Sem snipers', veto: true,
      vote: m.sniperCount <= cfg.MAX_SNIPER_COUNT && m.sniperPct <= cfg.MAX_SNIPER_SUPPLY_PCT,
      why: `${m.sniperCount} carteiras compraram nos primeiros ${cfg.SNIPER_WINDOW_SECONDS}s e seguram ${fmt(m.sniperPct)}%`,
    },
    {
      id: 'honeypot', label: 'Dá pra vender', veto: true,
      vote: m.sellersOk >= 1,
      why: m.sellersOk >= 1 ? `${m.sellersOk} carteiras já venderam com sucesso` : 'ninguém conseguiu vender ainda',
    },
    {
      id: 'compradores', label: 'Gente comprando', veto: false,
      vote: m.uniqueBuyers >= cfg.MIN_UNIQUE_BUYERS,
      why: `${m.uniqueBuyers} compradores diferentes (mín ${cfg.MIN_UNIQUE_BUYERS})`,
    },
    {
      id: 'atividade', label: 'Movimento', veto: false,
      vote: m.trades >= cfg.MIN_TRADES,
      why: `${m.trades} operações (mín ${cfg.MIN_TRADES})`,
    },
    {
      id: 'pressao', label: 'Mais compra que venda', veto: false,
      vote: m.buyVolSol > m.sellVolSol * 1.3,
      why: `compras ${fmt(m.buyVolSol, 2)} SOL × vendas ${fmt(m.sellVolSol, 2)} SOL`,
    },
    {
      id: 'faixa', label: 'Market cap na faixa', veto: false,
      vote: m.mcapSol >= cfg.MIN_MCAP_SOL && m.mcapSol <= cfg.MAX_MCAP_SOL,
      why: `market cap ${fmt(m.mcapSol, 0)} SOL (faixa ${cfg.MIN_MCAP_SOL}–${cfg.MAX_MCAP_SOL})`,
    },
    {
      id: 'tendencia', label: 'Não está despencando', veto: false,
      vote: m.mcapSol >= m.peakMcapSol * 0.8,
      why: `está a ${fmt((m.mcapSol / m.peakMcapSol) * 100, 0)}% do topo`,
    },
  ];
  const yes = agents.filter((a) => a.vote).length;
  const vetoedBy = agents.filter((a) => a.veto && !a.vote).map((a) => a.label);
  const approved = vetoedBy.length === 0 && yes >= cfg.MIN_YES_VOTES;
  return { agents, yes, vetoedBy, approved, metrics: m };
}
