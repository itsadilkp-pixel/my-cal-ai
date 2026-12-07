# Bulky AI

Bulky AI is a mobile meal and macro tracking app built with Expo. The repository starts with the project foundation. The app scaffold and service integrations follow.

## Development

Use Node.js 22 and the matching Expo SDK 57 dependency set. Android is the first development target. Plan to verify iOS on a supported macOS build host or cloud build and iOS device.

Copy `.env.example` to the ignored local `.env` and fill in the relevant values as the integrations are configured. The template lists the full environment contract.

Once the scaffold is present, run `npm install` and build the development client with `npx expo run:android` or `npx expo run:ios` on the supported host. See [the v1 plan](PLAN.md) for project scope.

## Wayfinder

[Open the Wayfinder Map](https://github.com/itsadilkp-pixel/my-cal-ai/issues/1) to review decisions or use the [build tracker](https://github.com/itsadilkp-pixel/my-cal-ai/issues/13) to work through the app. See the [roadmap and research notes](docs/wayfinder/README.md) for details.
