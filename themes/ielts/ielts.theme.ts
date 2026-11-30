// The ielts theme. `astryx experimental theme editor` wrote this file once and never changes it again.
// The checked settings live in ielts.settings.json and the generated ielts.settings.ts;
// change them with `astryx experimental theme editor set ielts ...`. Add your own changes below: they win over the settings.
import {defineTheme} from '@astryxdesign/core/theme';
import {ieltsSettings} from './ielts.settings';

export const ieltsTheme = defineTheme({
  extends: ieltsSettings,
  name: 'ielts',
});
