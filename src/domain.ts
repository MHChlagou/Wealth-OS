export type Currency = 'EUR'|'USD'|'GBP'|'TND'
export type TransactionKind = 'income'|'expense'|'transfer'
export type AssetClass = 'cash'|'savings'|'equity'|'etf'|'bond'|'crypto'|'commodity'|'real-estate'|'other'
export type TradeEnvironment = 'backtest'|'paper'|'live'
export type TradeSide = 'buy'|'sell'
export interface Transaction { id:string; date:string; kind:TransactionKind; amountMinor:number; currency:Currency; category:string; description:string; account:string; createdAt:string }
export interface Budget { id:string; month:string; category:string; limitMinor:number; currency:Currency }
export interface Asset { id:string; name:string; symbol:string; assetClass:AssetClass; quantity:number; costBasisMinor:number; marketValueMinor:number; currency:Currency; valuationDate:string; includeInLiquidGoal:boolean }
export interface Liability { id:string; name:string; balanceMinor:number; currency:Currency; updatedAt:string }
export interface Trade { id:string; date:string; symbol:string; strategy:string; side:TradeSide; pnlMinor:number; feesMinor:number; currency:Currency; environment:TradeEnvironment }
export interface MarketNote { id:string; symbol:string; thesis:string; bias:'bullish'|'bearish'|'neutral'; horizon:string; updatedAt:string }
export interface WealthState {
 schemaVersion:1; transactions:Transaction[]; budgets:Budget[]; assets:Asset[]; liabilities:Liability[];
 trades:Trade[]; marketNotes:MarketNote[];
 goal:{targetMinor:number;currency:Currency;deadline:string;startingMinor:number};
 preferences:{currency:Currency;locale:'en'|'fr';displayName:string}
}
export const STORAGE_KEY='wealth-os:v1'
export const DEFAULT_STATE:WealthState={schemaVersion:1,transactions:[],budgets:[],assets:[],liabilities:[],trades:[],marketNotes:[],goal:{targetMinor:5000000,currency:'EUR',deadline:'2027-12-31',startingMinor:0},preferences:{currency:'EUR',locale:'en',displayName:''}}
export const CATEGORIES=['Housing','Groceries','Transport','Utilities','Insurance','Health','Restaurants','Shopping','Travel','Subscriptions','Education','Business','Salary','Side income','Investment income','Other']
export const ASSET_CLASSES:AssetClass[]=['cash','savings','equity','etf','bond','crypto','commodity','real-estate','other']
export const CURRENCIES:Currency[]=['EUR','USD','GBP','TND']
export function makeId(){return globalThis.crypto?.randomUUID?.()??('wos-'+Date.now()+'-'+Math.random().toString(36).slice(2))}
export function todayISO(){return new Date().toISOString().slice(0,10)}
export function minorDigits(currency:Currency){return currency==='TND'?3:2}\nexport function toMinor(value:number,currency:Currency='EUR'){if(!Number.isFinite(value))throw new Error('Amount must be finite');const factor=10**minorDigits(currency);return Math.round((value+Number.EPSILON)*factor)}
export function fromMinor(value:number,currency:Currency='EUR'){return value/(10**minorDigits(currency))}
export function formatMoney(minor:number,currency:Currency,locale='en'){return new Intl.NumberFormat(locale==='fr'?'fr-FR':'en-GB',{style:'currency',currency,maximumFractionDigits:minorDigits(currency)}).format(fromMinor(minor,currency))}
export function sumMinor(values:number[]){return values.reduce((a,b)=>a+b,0)}
export function netWorth(s:WealthState,c:Currency){return s.assets.filter(a=>a.currency===c).reduce((n,a)=>n+a.marketValueMinor,0)-s.liabilities.filter(l=>l.currency===c).reduce((n,l)=>n+l.balanceMinor,0)}
export function monthlyCashFlow(s:WealthState,m:string,c:Currency){const rows=s.transactions.filter(t=>t.date.startsWith(m)&&t.currency===c&&t.kind!=='transfer');const income=sumMinor(rows.filter(t=>t.kind==='income').map(t=>t.amountMinor));const expenses=sumMinor(rows.filter(t=>t.kind==='expense').map(t=>t.amountMinor));return{income,expenses,net:income-expenses,savingsRate:income>0?(income-expenses)/income:0}}
export function budgetProgress(s:WealthState,m:string,c:Currency){return s.budgets.filter(b=>b.month===m&&b.currency===c).map(b=>{const spent=sumMinor(s.transactions.filter(t=>t.kind==='expense'&&t.currency===c&&t.category===b.category&&t.date.startsWith(m)).map(t=>t.amountMinor));return{...b,spent,remaining:b.limitMinor-spent,ratio:b.limitMinor>0?spent/b.limitMinor:0}})}
export function tradingMetrics(trades:Trade[],c:Currency){const rows=trades.filter(t=>t.currency===c);const pnls=rows.map(t=>t.pnlMinor-t.feesMinor);const wins=pnls.filter(v=>v>0),losses=pnls.filter(v=>v<0);const grossProfit=sumMinor(wins),grossLoss=Math.abs(sumMinor(losses)),net=sumMinor(pnls);return{count:rows.length,wins:wins.length,losses:losses.length,winRate:rows.length?wins.length/rows.length:0,grossProfit,grossLoss,net,profitFactor:grossLoss>0?grossProfit/grossLoss:grossProfit>0?null:0,expectancy:rows.length?net/rows.length:0}}
export function requiredMonthlySaving(current:number,target:number,deadline:string,now=new Date()){const remaining=Math.max(0,target-current);const end=new Date(deadline+'T00:00:00');const months=Math.max(1,(end.getFullYear()-now.getFullYear())*12+(end.getMonth()-now.getMonth())+1);return Math.ceil(remaining/months)}
export function validateState(input:unknown):WealthState{if(!input||typeof input!=='object')throw new Error('Invalid backup object');const v=input as Partial<WealthState>;if(v.schemaVersion!==1)throw new Error('Unsupported backup schema version');for(const k of ['transactions','budgets','assets','liabilities','trades','marketNotes'] as const)if(!Array.isArray(v[k]))throw new Error('Invalid backup: '+k);if(!v.goal||!v.preferences)throw new Error('Invalid backup: missing settings');return v as WealthState}
