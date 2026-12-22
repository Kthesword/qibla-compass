# Qibla Compass

A compass for Android and iPhone that shows the direction of the Qibla. It works in any country, without internet.

- **Accurate:** shows true north, using the phone's combined sensors and a built-in magnetic model
- **Offline:** GPS and the city list work without a network
- **Over 18,000 places** for phones without GPS, including about 11,000 towns and villages in Ethiopia
- **English and Arabic**
- **Helpful warnings** when metal is nearby or the compass needs calibrating

## Contact

Have a problem, an idea or a question? Use **Contact us** in the app (the envelope at the top), or reach me here:

| | |
|---|---|
| Telegram | [@k_the_sword](https://t.me/k_the_sword) |
| WhatsApp | [+251 909 561 875](https://wa.me/251909561875) |
| GitHub | [@Kthesword](https://github.com/Kthesword) |

## Privacy

- Your location stays on your phone. It is never sent anywhere.
- Contact us sends only what you write, the contact you choose to give, and the details shown on the screen: app version, phone model, system version and compass state.
- Messages are stored on Cloudflare and delivered through Telegram. They are used only to reply and to improve the app. To have yours deleted, contact me.

## For developers

Built with Expo and React Native. You need Node.js.

```
npm install
npm start
npm test
```

[PLAN.md](PLAN.md) explains how the compass and Qibla are calculated and how to build the app. The contact server is in [server/](server/README.md).

City data: [GeoNames](https://www.geonames.org/), CC BY 4.0.
