# Smart Recovery Vitals

Create a responsive Vietnamese web dashboard named Smart Recovery for a university IoT project.

Design:

Clean, modern healthcare interface.

White background, pastel blue and green.

Vietnamese language.

Responsive on laptop and smartphone.

Features:

Display heart rate (BPM).

Display SpO₂ (%).

Display skin temperature (°C).

Display recovery time.

Show heart rate, SpO₂ and temperature charts.

Calculate heart rate recovery after 60 and 120 seconds.

Display measurement history.

Filter data by device and date.

Export measurement history to CSV.

Display device connection and last update status.

Connect to my existing Supabase project and use the existing sensor_data table.

Database columns:
id, device_id, heart_rate, spo2, temperature, red_raw, ir_raw, sampling_interval, recovery_time, created_at.

Use existing DEMO records for testing. Clearly label simulated data. Do not recreate the database table, disable RLS, or expose secret API keys.

Display unavailable sensor values as "--". This is an educational prototype, not a medical diagnostic device.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/3ec6cd9e-5533-5e92-956d-15f34dee07a9).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
