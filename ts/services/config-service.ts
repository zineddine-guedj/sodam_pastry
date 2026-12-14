(function () {
  // The business details live here. The owner's studio can change the three rules below,
  // and for now that change is only seen in the owner's own browser.
  type Rules = Pick<SiteConfig, 'customCakeNoticeDays' | 'dailyLimit' | 'depositPercent'>;
  const current: SiteConfig = {
    businessName: 'Sodam Pastry', phone: '+213 555 000 000', whatsappNumber: '',
    email: 'hello@sodam.example', address: 'Algiers, Algeria',
    hours: ['Sunday–Thursday · 10:00–18:00', 'Friday–Saturday · By arrangement'],
    noticeHours: 48, customCakeNoticeDays: 5, dailyLimit: 3, depositPercent: 30
  };
  const KEY = window.SodamConstants.keys.config;
  const ruleNames = ['customCakeNoticeDays', 'dailyLimit', 'depositPercent'] as const;
  const saved = window.SodamStorage.read<Partial<Rules> | null>(KEY, null);
  ruleNames.forEach(name => {
    const value = saved?.[name];
    if (typeof value === 'number') current[name] = value;
  });

  function get<K extends keyof SiteConfig>(key: K) { return current[key]; }
  function setRules(rules: Rules) {
    try { window.SodamStorage.write(KEY, rules); } catch (error) { throw new Error('Could not save the rules in this browser.'); }
    Object.assign(current, rules);
  }
  function noticeFor(category?: CreationCategory) {
    const { t } = window.SodamI18n;
    const hours = category === 'custom-cakes' ? Math.max(current.noticeHours, current.customCakeNoticeDays * 24) : current.noticeHours;
    const label = hours > 48 && hours % 24 === 0 ? t('{count} days', { count: hours / 24 }) : t('{count} hours', { count: hours });
    return { hours, label };
  }
  window.SodamConfig = { get, setRules, noticeFor };
})();
