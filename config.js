// إعدادات الاتصال بـ Supabase. المفتاح هنا عام (publishable) ومحمي بقواعد الصلاحيات (RLS) في قاعدة البيانات.
window.BAYITANA_VERSION = '23'; // رقم نسخة التطبيق، يطابق version.json
window.BAYITANA_CONFIG = {
  theme: 'calm', // الثيم الدافئ الهادئ؛ فارغ = الشكل القديم
  supabaseUrl: 'https://thnfewbzqrahzvehwnrv.supabase.co',
  supabaseKey: 'sb_publishable_pzEnlYAt_1bzPHc6WXwJOQ_dGfUxWPR',
  // المفتاح العام للإشعارات (Web Push / VAPID)
  vapidPublic: 'BPhc-P2W3PS-0Po43xLlHDHMeHs3JY9Zp1OCLXA26n6vwzwRiIzjo06-rQQIrPirfi_6w8A0gxuVqpoZUjsxUfI'
};
