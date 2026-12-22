import 'dotenv/config';
import { db } from './client.js';
import { roles, permissions, rolePermissions } from './schema/roles.js';
import { plans, planLimits } from './schema/subscriptions.js';
import { countries } from './schema/countries.js';
import { states } from './schema/states.js';
import { ROLES } from '../config/constants.js';
import { logger } from '../config/logger.js';
import { eq } from 'drizzle-orm';

const SYSTEM_PERMISSIONS: Array<{ code: string; name: string; module: string }> = [
  { code: 'business.manage', name: 'Manage business settings', module: 'businesses' },
  { code: 'staff.manage', name: 'Manage staff', module: 'staff' },
  { code: 'appointments.manage', name: 'Manage appointments', module: 'appointments' },
  { code: 'appointments.view', name: 'View appointments', module: 'appointments' },
  { code: 'clients.manage', name: 'Manage clients', module: 'clients' },
  { code: 'clients.view', name: 'View clients', module: 'clients' },
  { code: 'services.manage', name: 'Manage services and packages', module: 'services' },
  { code: 'payments.manage', name: 'Manage payments and invoices', module: 'payments' },
  { code: 'marketing.manage', name: 'Manage marketing campaigns', module: 'marketing' },
  { code: 'reports.view', name: 'View dashboard and reports', module: 'dashboard' },
  { code: 'settings.manage', name: 'Manage business configuration', module: 'settings' },
];

const SYSTEM_ROLES: Array<{ code: string; name: string; permissions: string[] }> = [
  {
    code: ROLES.BUSINESS_OWNER,
    name: 'Business Owner',
    permissions: SYSTEM_PERMISSIONS.map((p) => p.code),
  },
  {
    code: ROLES.BUSINESS_MANAGER,
    name: 'Business Manager',
    permissions: [
      'staff.manage',
      'appointments.manage',
      'appointments.view',
      'clients.manage',
      'clients.view',
      'services.manage',
      'payments.manage',
      'marketing.manage',
      'reports.view',
    ],
  },
  {
    code: ROLES.RECEPTIONIST,
    name: 'Receptionist',
    permissions: ['appointments.manage', 'appointments.view', 'clients.manage', 'clients.view'],
  },
  {
    code: ROLES.STAFF,
    name: 'Staff',
    permissions: ['appointments.view', 'clients.view'],
  },
];

async function seedPermissionsAndRoles(): Promise<void> {
  for (const permission of SYSTEM_PERMISSIONS) {
    await db.insert(permissions).values(permission).onConflictDoNothing({ target: permissions.code });
  }

  for (const role of SYSTEM_ROLES) {
    const [existing] = await db
      .select()
      .from(roles)
      .where(eq(roles.code, role.code))
      .limit(1);

    const roleRow =
      existing ??
      (
        await db
          .insert(roles)
          .values({ code: role.code, name: role.name, businessId: null })
          .returning()
      )[0];

    if (!roleRow) continue;

    const permissionRows = await db.select().from(permissions);
    const codeToId = new Map(permissionRows.map((p) => [p.code, p.id]));

    for (const permissionCode of role.permissions) {
      const permissionId = codeToId.get(permissionCode);
      if (!permissionId) continue;
      await db
        .insert(rolePermissions)
        .values({ roleId: roleRow.id, permissionId })
        .onConflictDoNothing();
    }
  }

  logger.info('Seeded system roles and permissions');
}

async function seedPlans(): Promise<void> {
  const [existing] = await db.select().from(plans).where(eq(plans.code, 'professional')).limit(1);
  if (existing) {
    logger.info('Plans already seeded, skipping');
    return;
  }

  const [professionalPlan] = await db
    .insert(plans)
    .values({
      code: 'professional',
      name: 'Professional',
      priceMinor: 49900,
      currency: 'INR',
      billingPeriod: 'monthly',
    })
    .returning();

  if (professionalPlan) {
    await db.insert(planLimits).values({
      planId: professionalPlan.id,
      analyticsAccess: true,
    });
  }

  await db
    .insert(plans)
    .values({
      code: 'professional_yearly',
      name: 'Professional',
      priceMinor: 499900,
      currency: 'INR',
      billingPeriod: 'yearly',
    })
    .onConflictDoNothing();

  logger.info('Seeded Professional subscription plan');
}

const COUNTRIES: Array<{ name: string; isoCode: string; dialCode?: string; currencyCode?: string; timezoneDefault?: string }> = [
  // South Asia
  { name: 'India', isoCode: 'IN', dialCode: '+91', currencyCode: 'INR', timezoneDefault: 'Asia/Kolkata' },
  { name: 'Nepal', isoCode: 'NP', dialCode: '+977', currencyCode: 'NPR', timezoneDefault: 'Asia/Kathmandu' },
  { name: 'Sri Lanka', isoCode: 'LK', dialCode: '+94', currencyCode: 'LKR', timezoneDefault: 'Asia/Colombo' },
  { name: 'Bangladesh', isoCode: 'BD', dialCode: '+880', currencyCode: 'BDT', timezoneDefault: 'Asia/Dhaka' },
  { name: 'Pakistan', isoCode: 'PK', dialCode: '+92', currencyCode: 'PKR', timezoneDefault: 'Asia/Karachi' },
  { name: 'Afghanistan', isoCode: 'AF', dialCode: '+93', currencyCode: 'AFN', timezoneDefault: 'Asia/Kabul' },
  { name: 'Maldives', isoCode: 'MV', dialCode: '+960', currencyCode: 'MVR', timezoneDefault: 'Indian/Maldives' },
  { name: 'Bhutan', isoCode: 'BT', dialCode: '+975', currencyCode: 'BTN', timezoneDefault: 'Asia/Thimphu' },
  // Southeast Asia
  { name: 'Singapore', isoCode: 'SG', dialCode: '+65', currencyCode: 'SGD', timezoneDefault: 'Asia/Singapore' },
  { name: 'Malaysia', isoCode: 'MY', dialCode: '+60', currencyCode: 'MYR', timezoneDefault: 'Asia/Kuala_Lumpur' },
  { name: 'Indonesia', isoCode: 'ID', dialCode: '+62', currencyCode: 'IDR', timezoneDefault: 'Asia/Jakarta' },
  { name: 'Philippines', isoCode: 'PH', dialCode: '+63', currencyCode: 'PHP', timezoneDefault: 'Asia/Manila' },
  { name: 'Thailand', isoCode: 'TH', dialCode: '+66', currencyCode: 'THB', timezoneDefault: 'Asia/Bangkok' },
  { name: 'Vietnam', isoCode: 'VN', dialCode: '+84', currencyCode: 'VND', timezoneDefault: 'Asia/Ho_Chi_Minh' },
  { name: 'Myanmar', isoCode: 'MM', dialCode: '+95', currencyCode: 'MMK', timezoneDefault: 'Asia/Yangon' },
  { name: 'Cambodia', isoCode: 'KH', dialCode: '+855', currencyCode: 'KHR', timezoneDefault: 'Asia/Phnom_Penh' },
  { name: 'Laos', isoCode: 'LA', dialCode: '+856', currencyCode: 'LAK', timezoneDefault: 'Asia/Vientiane' },
  { name: 'Brunei', isoCode: 'BN', dialCode: '+673', currencyCode: 'BND', timezoneDefault: 'Asia/Brunei' },
  { name: 'Timor-Leste', isoCode: 'TL', dialCode: '+670', currencyCode: 'USD', timezoneDefault: 'Asia/Dili' },
  // East Asia
  { name: 'China', isoCode: 'CN', dialCode: '+86', currencyCode: 'CNY', timezoneDefault: 'Asia/Shanghai' },
  { name: 'Japan', isoCode: 'JP', dialCode: '+81', currencyCode: 'JPY', timezoneDefault: 'Asia/Tokyo' },
  { name: 'South Korea', isoCode: 'KR', dialCode: '+82', currencyCode: 'KRW', timezoneDefault: 'Asia/Seoul' },
  { name: 'Taiwan', isoCode: 'TW', dialCode: '+886', currencyCode: 'TWD', timezoneDefault: 'Asia/Taipei' },
  { name: 'Hong Kong', isoCode: 'HK', dialCode: '+852', currencyCode: 'HKD', timezoneDefault: 'Asia/Hong_Kong' },
  { name: 'Macau', isoCode: 'MO', dialCode: '+853', currencyCode: 'MOP', timezoneDefault: 'Asia/Macau' },
  { name: 'Mongolia', isoCode: 'MN', dialCode: '+976', currencyCode: 'MNT', timezoneDefault: 'Asia/Ulaanbaatar' },
  // Middle East
  { name: 'United Arab Emirates', isoCode: 'AE', dialCode: '+971', currencyCode: 'AED', timezoneDefault: 'Asia/Dubai' },
  { name: 'Saudi Arabia', isoCode: 'SA', dialCode: '+966', currencyCode: 'SAR', timezoneDefault: 'Asia/Riyadh' },
  { name: 'Qatar', isoCode: 'QA', dialCode: '+974', currencyCode: 'QAR', timezoneDefault: 'Asia/Qatar' },
  { name: 'Kuwait', isoCode: 'KW', dialCode: '+965', currencyCode: 'KWD', timezoneDefault: 'Asia/Kuwait' },
  { name: 'Bahrain', isoCode: 'BH', dialCode: '+973', currencyCode: 'BHD', timezoneDefault: 'Asia/Bahrain' },
  { name: 'Oman', isoCode: 'OM', dialCode: '+968', currencyCode: 'OMR', timezoneDefault: 'Asia/Muscat' },
  { name: 'Jordan', isoCode: 'JO', dialCode: '+962', currencyCode: 'JOD', timezoneDefault: 'Asia/Amman' },
  { name: 'Lebanon', isoCode: 'LB', dialCode: '+961', currencyCode: 'LBP', timezoneDefault: 'Asia/Beirut' },
  { name: 'Israel', isoCode: 'IL', dialCode: '+972', currencyCode: 'ILS', timezoneDefault: 'Asia/Jerusalem' },
  { name: 'Turkey', isoCode: 'TR', dialCode: '+90', currencyCode: 'TRY', timezoneDefault: 'Europe/Istanbul' },
  { name: 'Iran', isoCode: 'IR', dialCode: '+98', currencyCode: 'IRR', timezoneDefault: 'Asia/Tehran' },
  { name: 'Iraq', isoCode: 'IQ', dialCode: '+964', currencyCode: 'IQD', timezoneDefault: 'Asia/Baghdad' },
  { name: 'Syria', isoCode: 'SY', dialCode: '+963', currencyCode: 'SYP', timezoneDefault: 'Asia/Damascus' },
  { name: 'Yemen', isoCode: 'YE', dialCode: '+967', currencyCode: 'YER', timezoneDefault: 'Asia/Aden' },
  // Central Asia
  { name: 'Kazakhstan', isoCode: 'KZ', dialCode: '+7', currencyCode: 'KZT', timezoneDefault: 'Asia/Almaty' },
  { name: 'Uzbekistan', isoCode: 'UZ', dialCode: '+998', currencyCode: 'UZS', timezoneDefault: 'Asia/Tashkent' },
  { name: 'Kyrgyzstan', isoCode: 'KG', dialCode: '+996', currencyCode: 'KGS', timezoneDefault: 'Asia/Bishkek' },
  { name: 'Tajikistan', isoCode: 'TJ', dialCode: '+992', currencyCode: 'TJS', timezoneDefault: 'Asia/Dushanbe' },
  { name: 'Turkmenistan', isoCode: 'TM', dialCode: '+993', currencyCode: 'TMT', timezoneDefault: 'Asia/Ashgabat' },
  // Western Europe
  { name: 'United Kingdom', isoCode: 'GB', dialCode: '+44', currencyCode: 'GBP', timezoneDefault: 'Europe/London' },
  { name: 'Germany', isoCode: 'DE', dialCode: '+49', currencyCode: 'EUR', timezoneDefault: 'Europe/Berlin' },
  { name: 'France', isoCode: 'FR', dialCode: '+33', currencyCode: 'EUR', timezoneDefault: 'Europe/Paris' },
  { name: 'Italy', isoCode: 'IT', dialCode: '+39', currencyCode: 'EUR', timezoneDefault: 'Europe/Rome' },
  { name: 'Spain', isoCode: 'ES', dialCode: '+34', currencyCode: 'EUR', timezoneDefault: 'Europe/Madrid' },
  { name: 'Portugal', isoCode: 'PT', dialCode: '+351', currencyCode: 'EUR', timezoneDefault: 'Europe/Lisbon' },
  { name: 'Netherlands', isoCode: 'NL', dialCode: '+31', currencyCode: 'EUR', timezoneDefault: 'Europe/Amsterdam' },
  { name: 'Belgium', isoCode: 'BE', dialCode: '+32', currencyCode: 'EUR', timezoneDefault: 'Europe/Brussels' },
  { name: 'Switzerland', isoCode: 'CH', dialCode: '+41', currencyCode: 'CHF', timezoneDefault: 'Europe/Zurich' },
  { name: 'Austria', isoCode: 'AT', dialCode: '+43', currencyCode: 'EUR', timezoneDefault: 'Europe/Vienna' },
  { name: 'Sweden', isoCode: 'SE', dialCode: '+46', currencyCode: 'SEK', timezoneDefault: 'Europe/Stockholm' },
  { name: 'Norway', isoCode: 'NO', dialCode: '+47', currencyCode: 'NOK', timezoneDefault: 'Europe/Oslo' },
  { name: 'Denmark', isoCode: 'DK', dialCode: '+45', currencyCode: 'DKK', timezoneDefault: 'Europe/Copenhagen' },
  { name: 'Finland', isoCode: 'FI', dialCode: '+358', currencyCode: 'EUR', timezoneDefault: 'Europe/Helsinki' },
  { name: 'Ireland', isoCode: 'IE', dialCode: '+353', currencyCode: 'EUR', timezoneDefault: 'Europe/Dublin' },
  { name: 'Greece', isoCode: 'GR', dialCode: '+30', currencyCode: 'EUR', timezoneDefault: 'Europe/Athens' },
  { name: 'Poland', isoCode: 'PL', dialCode: '+48', currencyCode: 'PLN', timezoneDefault: 'Europe/Warsaw' },
  { name: 'Czech Republic', isoCode: 'CZ', dialCode: '+420', currencyCode: 'CZK', timezoneDefault: 'Europe/Prague' },
  { name: 'Hungary', isoCode: 'HU', dialCode: '+36', currencyCode: 'HUF', timezoneDefault: 'Europe/Budapest' },
  { name: 'Romania', isoCode: 'RO', dialCode: '+40', currencyCode: 'RON', timezoneDefault: 'Europe/Bucharest' },
  { name: 'Ukraine', isoCode: 'UA', dialCode: '+380', currencyCode: 'UAH', timezoneDefault: 'Europe/Kiev' },
  { name: 'Russia', isoCode: 'RU', dialCode: '+7', currencyCode: 'RUB', timezoneDefault: 'Europe/Moscow' },
  // North America
  { name: 'United States', isoCode: 'US', dialCode: '+1', currencyCode: 'USD', timezoneDefault: 'America/New_York' },
  { name: 'Canada', isoCode: 'CA', dialCode: '+1', currencyCode: 'CAD', timezoneDefault: 'America/Toronto' },
  { name: 'Mexico', isoCode: 'MX', dialCode: '+52', currencyCode: 'MXN', timezoneDefault: 'America/Mexico_City' },
  // Caribbean & Central America
  { name: 'Cuba', isoCode: 'CU', dialCode: '+53', currencyCode: 'CUP', timezoneDefault: 'America/Havana' },
  { name: 'Jamaica', isoCode: 'JM', dialCode: '+1', currencyCode: 'JMD', timezoneDefault: 'America/Jamaica' },
  { name: 'Dominican Republic', isoCode: 'DO', dialCode: '+1', currencyCode: 'DOP', timezoneDefault: 'America/Santo_Domingo' },
  { name: 'Trinidad and Tobago', isoCode: 'TT', dialCode: '+1', currencyCode: 'TTD', timezoneDefault: 'America/Port_of_Spain' },
  { name: 'Guatemala', isoCode: 'GT', dialCode: '+502', currencyCode: 'GTQ', timezoneDefault: 'America/Guatemala' },
  { name: 'Panama', isoCode: 'PA', dialCode: '+507', currencyCode: 'PAB', timezoneDefault: 'America/Panama' },
  { name: 'Costa Rica', isoCode: 'CR', dialCode: '+506', currencyCode: 'CRC', timezoneDefault: 'America/Costa_Rica' },
  // South America
  { name: 'Brazil', isoCode: 'BR', dialCode: '+55', currencyCode: 'BRL', timezoneDefault: 'America/Sao_Paulo' },
  { name: 'Argentina', isoCode: 'AR', dialCode: '+54', currencyCode: 'ARS', timezoneDefault: 'America/Argentina/Buenos_Aires' },
  { name: 'Colombia', isoCode: 'CO', dialCode: '+57', currencyCode: 'COP', timezoneDefault: 'America/Bogota' },
  { name: 'Chile', isoCode: 'CL', dialCode: '+56', currencyCode: 'CLP', timezoneDefault: 'America/Santiago' },
  { name: 'Peru', isoCode: 'PE', dialCode: '+51', currencyCode: 'PEN', timezoneDefault: 'America/Lima' },
  { name: 'Venezuela', isoCode: 'VE', dialCode: '+58', currencyCode: 'VES', timezoneDefault: 'America/Caracas' },
  { name: 'Ecuador', isoCode: 'EC', dialCode: '+593', currencyCode: 'USD', timezoneDefault: 'America/Guayaquil' },
  { name: 'Bolivia', isoCode: 'BO', dialCode: '+591', currencyCode: 'BOB', timezoneDefault: 'America/La_Paz' },
  { name: 'Paraguay', isoCode: 'PY', dialCode: '+595', currencyCode: 'PYG', timezoneDefault: 'America/Asuncion' },
  { name: 'Uruguay', isoCode: 'UY', dialCode: '+598', currencyCode: 'UYU', timezoneDefault: 'America/Montevideo' },
  // Africa
  { name: 'South Africa', isoCode: 'ZA', dialCode: '+27', currencyCode: 'ZAR', timezoneDefault: 'Africa/Johannesburg' },
  { name: 'Nigeria', isoCode: 'NG', dialCode: '+234', currencyCode: 'NGN', timezoneDefault: 'Africa/Lagos' },
  { name: 'Kenya', isoCode: 'KE', dialCode: '+254', currencyCode: 'KES', timezoneDefault: 'Africa/Nairobi' },
  { name: 'Ghana', isoCode: 'GH', dialCode: '+233', currencyCode: 'GHS', timezoneDefault: 'Africa/Accra' },
  { name: 'Ethiopia', isoCode: 'ET', dialCode: '+251', currencyCode: 'ETB', timezoneDefault: 'Africa/Addis_Ababa' },
  { name: 'Tanzania', isoCode: 'TZ', dialCode: '+255', currencyCode: 'TZS', timezoneDefault: 'Africa/Dar_es_Salaam' },
  { name: 'Uganda', isoCode: 'UG', dialCode: '+256', currencyCode: 'UGX', timezoneDefault: 'Africa/Kampala' },
  { name: 'Egypt', isoCode: 'EG', dialCode: '+20', currencyCode: 'EGP', timezoneDefault: 'Africa/Cairo' },
  { name: 'Morocco', isoCode: 'MA', dialCode: '+212', currencyCode: 'MAD', timezoneDefault: 'Africa/Casablanca' },
  { name: 'Algeria', isoCode: 'DZ', dialCode: '+213', currencyCode: 'DZD', timezoneDefault: 'Africa/Algiers' },
  { name: 'Tunisia', isoCode: 'TN', dialCode: '+216', currencyCode: 'TND', timezoneDefault: 'Africa/Tunis' },
  { name: 'Senegal', isoCode: 'SN', dialCode: '+221', currencyCode: 'XOF', timezoneDefault: 'Africa/Dakar' },
  { name: 'Cameroon', isoCode: 'CM', dialCode: '+237', currencyCode: 'XAF', timezoneDefault: 'Africa/Douala' },
  { name: 'Zimbabwe', isoCode: 'ZW', dialCode: '+263', currencyCode: 'ZWL', timezoneDefault: 'Africa/Harare' },
  { name: 'Zambia', isoCode: 'ZM', dialCode: '+260', currencyCode: 'ZMW', timezoneDefault: 'Africa/Lusaka' },
  { name: 'Rwanda', isoCode: 'RW', dialCode: '+250', currencyCode: 'RWF', timezoneDefault: 'Africa/Kigali' },
  // Oceania
  { name: 'Australia', isoCode: 'AU', dialCode: '+61', currencyCode: 'AUD', timezoneDefault: 'Australia/Sydney' },
  { name: 'New Zealand', isoCode: 'NZ', dialCode: '+64', currencyCode: 'NZD', timezoneDefault: 'Pacific/Auckland' },
  { name: 'Fiji', isoCode: 'FJ', dialCode: '+679', currencyCode: 'FJD', timezoneDefault: 'Pacific/Fiji' },
  { name: 'Papua New Guinea', isoCode: 'PG', dialCode: '+675', currencyCode: 'PGK', timezoneDefault: 'Pacific/Port_Moresby' },
];

const INDIA_STATES = [
  'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh',
  'Goa', 'Gujarat', 'Haryana', 'Himachal Pradesh', 'Jharkhand',
  'Karnataka', 'Kerala', 'Madhya Pradesh', 'Maharashtra', 'Manipur',
  'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
  'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura',
  'Uttar Pradesh', 'Uttarakhand', 'West Bengal',
  // Union Territories
  'Andaman and Nicobar Islands', 'Chandigarh', 'Dadra and Nagar Haveli and Daman and Diu',
  'Delhi', 'Jammu and Kashmir', 'Ladakh', 'Lakshadweep', 'Puducherry',
];

async function seedCountriesAndStates(): Promise<void> {
  for (const country of COUNTRIES) {
    await db.insert(countries).values(country).onConflictDoNothing({ target: countries.isoCode });
  }

  const [india] = await db.select().from(countries).where(eq(countries.isoCode, 'IN')).limit(1);
  if (!india) {
    logger.warn('India row missing, skipping states seed');
    return;
  }

  for (const name of INDIA_STATES) {
    await db.insert(states).values({ name, countryId: india.id }).onConflictDoNothing();
  }
  // "Other" state for non-India users who cannot find their state
  await db.insert(states).values({ name: 'Other', countryId: india.id }).onConflictDoNothing();

  logger.info('Seeded countries and states');
}

async function main(): Promise<void> {
  logger.info('Starting database seed');
  await seedPermissionsAndRoles();
  await seedPlans();
  await seedCountriesAndStates();
  logger.info('Database seed completed');
  process.exit(0);
}

void main().catch((err) => {
  logger.error({ err }, 'Seed failed');
  process.exit(1);
});
