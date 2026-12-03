// Study Desk: maintained Astryx theme overrides, built on editor-managed settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {ieltsSettings} from './ielts.settings';
const surface = {
  backgroundColor:'var(--color-background-card)', backgroundImage:'none',
  backdropFilter:'none', WebkitBackdropFilter:'none',
  border:'1px solid var(--color-border)', borderRadius:'var(--radius-container)', boxShadow:'none',
};
export const ieltsTheme = defineTheme({extends:ieltsSettings,name:'ielts',tokens:{
  '--color-background-body':['#f5f7fa','#0c1118'],
  '--color-background-surface':['#ffffff','#111923'],
  '--color-background-card':['#ffffff','#151f2c'],
  '--color-background-popover':['#ffffff','#182432'],
  '--color-background-muted':['#edf1f5','#202e3e'],
  '--color-text-primary':['#172033','#edf3fa'],
  '--color-text-secondary':['#4b596b','#b6c3d4'],
  '--color-icon-primary':['#172033','#edf3fa'],
  '--color-icon-secondary':['#526274','#b6c3d4'],
  '--color-border':['#d4dde7','#344459'],
  '--color-border-emphasized':['#64748b','#64748b'],
  '--color-accent':['#0f766e','#5eead4'],
  '--color-text-accent':['#0f766e','#5eead4'],
  '--color-icon-accent':['#0f766e','#5eead4'],
  '--color-accent-muted':['#d5efea','#153d3b'],
  '--color-on-accent':['#ffffff','#082f2b'],
  '--focus-outline-color':['#0f766e','#5eead4'],
  '--text-body-size':'1rem','--text-body-leading':'1.6',
  '--text-supporting-size':'0.8125rem','--text-supporting-leading':'1.5',
  '--text-label-size':'1rem','--text-label-leading':'1.5',
},components:{
  'app-shell':{base:{backgroundColor:'var(--color-background-body)',backgroundImage:'none'}},
  'app-shell-header':{base:{backgroundColor:'var(--color-background-body)',backgroundImage:'none',backdropFilter:'none',WebkitBackdropFilter:'none',borderBottom:'1px solid var(--color-border)'}},
  'app-shell-sidenav':{base:{backgroundColor:'var(--color-background-surface)',backgroundImage:'none',backdropFilter:'none',WebkitBackdropFilter:'none',borderRight:'1px solid var(--color-border)'}},
  section:{'variant:section':surface},
  card:{base:surface,'variant:default':surface},
  button:{'size:md':{minHeight:'2.75rem',minWidth:'2.75rem'},'size:lg':{minHeight:'3rem',minWidth:'3rem'},'size:sm':{minHeight:'2.75rem',minWidth:'2.75rem'}},
  'text-input':{base:{minHeight:'2.75rem'}},
  selector:{base:{minHeight:'2.75rem'}},
  tab:{base:{minHeight:'2.75rem'}},
  'side-nav-item':{base:{minHeight:'2.75rem'},selected:{backgroundColor:'var(--color-accent-muted)',color:'var(--color-text-accent)'}},
}});
