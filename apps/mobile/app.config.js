// En EAS Build, google-services.json no viaja con el código (está en .gitignore).
// Se sube una sola vez como variable de tipo archivo:
//   eas env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --environment preview --visibility sensitive
// En local se usa el archivo que está junto a app.json.
module.exports = ({ config }) => ({
  ...config,
  android: {
    ...config.android,
    googleServicesFile: process.env.GOOGLE_SERVICES_JSON ?? './google-services.json',
  },
});
