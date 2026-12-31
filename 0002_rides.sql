-- Viajes y reservas de ComparteGalicia. user_id es TEXT (Better Auth).

create table if not exists profiles (
  user_id      text primary key,
  display_name text not null,
  phone        text not null,
  updated_at   timestamptz not null default now()
);

create table if not exists rides (
  id              serial primary key,
  driver_user_id  text not null,
  origin          text not null,
  destination     text not null,
  departure_date  text not null,
  departure_time  text not null,
  seats_total     integer not null,
  seats_free      integer not null,
  driver_name     text not null,
  driver_phone    text not null,
  car_info        text,
  notes           text,
  created_at      timestamptz not null default now()
);

create index if not exists rides_driver_idx on rides (driver_user_id);
create index if not exists rides_when_idx on rides (departure_date, departure_time);

create table if not exists bookings (
  id                 serial primary key,
  ride_id            integer not null references rides (id) on delete cascade,
  passenger_user_id  text not null,
  passenger_name     text not null,
  passenger_phone    text not null,
  seats              integer not null,
  fee_cents          integer not null default 100,
  payment_status     text not null default 'pendiente',
  created_at         timestamptz not null default now()
);

create unique index if not exists bookings_ride_passenger_idx
  on bookings (ride_id, passenger_user_id);
create index if not exists bookings_passenger_idx on bookings (passenger_user_id);
create index if not exists bookings_ride_idx on bookings (ride_id);
