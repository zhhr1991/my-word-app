const { withAndroidManifest, withDangerousMod } = require('@expo/config-plugins');
const fs = require('fs');
const path = require('path');

function withTextCapture(config) {
  config = withAndroidManifest(config, (config) => {
    const manifest = config.modResults;
    const app = manifest.manifest.application[0];
    app.activity = app.activity || [];
    const existing = app.activity.find((item) => item.$?.['android:name'] === '.TextCaptureActivity');
    if (!existing) {
      app.activity.push({
        $: {
          'android:name': '.TextCaptureActivity',
          'android:label': 'My Words',
          'android:exported': 'true',
          'android:theme': '@android:style/Theme.Translucent.NoTitleBar',
          'android:excludeFromRecents': 'true',
          'android:noHistory': 'true'
        },
        'intent-filter': [
          {
            action: [{ $: { 'android:name': 'android.intent.action.PROCESS_TEXT' } }],
            category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
            data: [{ $: { 'android:mimeType': 'text/plain' } }]
          },
          {
            action: [{ $: { 'android:name': 'android.intent.action.SEND' } }],
            category: [{ $: { 'android:name': 'android.intent.category.DEFAULT' } }],
            data: [{ $: { 'android:mimeType': 'text/plain' } }]
          }
        ]
      });
    }
    const main = app.activity.find((item) => item.$?.['android:name'] === '.MainActivity');
    if (main) main.$['android:launchMode'] = 'singleTask';
    return config;
  });

  return withDangerousMod(config, ['android', async (config) => {
    const packageName = config.android.package || 'com.mywords.vocabulary';
    const packagePath = packageName.replace(/\./g, '/');
    const javaRoot = path.join(config.modRequest.platformProjectRoot, 'app', 'src', 'main', 'java', packagePath);
    fs.mkdirSync(javaRoot, { recursive: true });
    const source = `package ${packageName}\n\nimport android.app.Activity\nimport android.content.Intent\nimport android.net.Uri\nimport android.os.Bundle\n\nclass TextCaptureActivity : Activity() {\n  override fun onCreate(savedInstanceState: Bundle?) {\n    super.onCreate(savedInstanceState)\n    val incoming = intent\n    val text = when (incoming.action) {\n      Intent.ACTION_PROCESS_TEXT -> incoming.getCharSequenceExtra(Intent.EXTRA_PROCESS_TEXT)?.toString()\n      Intent.ACTION_SEND -> incoming.getCharSequenceExtra(Intent.EXTRA_TEXT)?.toString()\n      else -> null\n    }?.trim()\n\n    if (!text.isNullOrBlank()) {\n      val uri = Uri.Builder().scheme("mywords").authority("capture").appendQueryParameter("text", text).build()\n      val launch = Intent(Intent.ACTION_VIEW, uri).setClassName(this, "${packageName}.MainActivity")\n      launch.addFlags(Intent.FLAG_ACTIVITY_CLEAR_TOP or Intent.FLAG_ACTIVITY_SINGLE_TOP)\n      startActivity(launch)\n    }\n    finish()\n  }\n}\n`;
    fs.writeFileSync(path.join(javaRoot, 'TextCaptureActivity.kt'), source);
    return config;
  }]);
}

module.exports = withTextCapture;
