const KEY='deepsea-clay-agents-v1';
export const AGENT_LIMIT=4;
export function loadAgents(){try{const value=JSON.parse(localStorage.getItem(KEY)||'[]');return Array.isArray(value)?value.slice(0,AGENT_LIMIT):[];}catch{return [];}}
export function saveAgent(config){const agents=loadAgents().filter(a=>a.id!==config.id);localStorage.setItem(KEY,JSON.stringify([config,...agents].slice(0,AGENT_LIMIT)));}
export function removeAgent(id){localStorage.setItem(KEY,JSON.stringify(loadAgents().filter(a=>a.id!==id)));}
