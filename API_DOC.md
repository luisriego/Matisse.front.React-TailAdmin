# API Documentation

This document provides a detailed overview of the API endpoints available for client frontends.

## Authentication

All API endpoints are protected and require a valid JSON Web Token (JWT) to be sent in the `Authorization` header.

```
Authorization: Bearer <your_jwt_token>
```

## Bounded Contexts

The API is organized into the following Bounded Contexts, each representing a specific area of the application's functionality:

- [Account](#account)
- [Expense](#expense)
- [Income](#income)
- [Gas](#gas)
- [ResidentUnit](#resident-unit)
- [BillingPolicy](#billingpolicy)
- [Slip](#slip)
- [User](#user)
- [Ledger](#ledger)
- [Setup](#setup)

---

## Account

The Account context manages all financial accounts.

### `GET /api/v1/accounts/health-check`

Performs a health check of the Account context. This endpoint does not require authentication.

**Responses:**

-   `200 OK`: The service is healthy.

**Example Response:**

```json
{
  "status": 200
}
```

### `PUT /api/v1/accounts/create`

Creates a new account and persists an **explicit opening balance** in one step (server: `CreateAccountCommand` / `CreateAccountCommandHandler`, EventStore, `InitialBalanceSet`; HTTP: `CreateAccountRequestDto` on `AccountCreatorPutController` — see backend OpenAPI on that controller).

**Request body (DTO / OpenAPI canonical shape, snake_case):**

```json
{
  "id": "a7b7b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3b",
  "name": "Cash",
  "initial_balance_in_cents": 150000,
  "initial_balance_date": "2026-04-17"
}
```

**Parameters:**

-   `id` (string, required): UUID of the new account.
-   `name` (string, required): Account name.
-   `initial_balance_in_cents` (integer, **required**): Opening balance in **minor units** (cents). `0` is valid (explicit zero opening on `initial_balance_date`).
-   `initial_balance_date` (string, **required**): `YYYY-MM-DD` for the opening journal.

If the API is configured to expose **camelCase** JSON, the same fields may appear as `initialBalanceInCents` / `initialBalanceDate`. Missing opening fields → **`400 Bad Request`** (covered by handler / creator / controller tests).

**Responses:**

-   `201 Created`: Account and opening balance recorded.
-   `400 Bad Request`: Validation failed (e.g. body without opening balance fields).

**Post-condition:** after create, `GET /api/v1/accounts/{id}/balance` must match the declared opening (same cent convention as the rest of the Account API); backend tests assert this.

**Later corrections:** `PUT /api/v1/accounts/{id}/initial-balance` remains available for **post-hoc** adjustments; it does not replace the mandatory opening on create.

### `PUT /api/v1/accounts/{id}/initial-balance`

Updates or sets the **initial balance** for an existing account (adjustments after onboarding). Body typically includes `amount` (minor units) and `date` (`YYYY-MM-DD`) per server implementation. Use when the opening must be corrected without recreating the account.

### `GET /api/v1/accounts`

Retrieves a list of all accounts.

**Responses:**

-   `200 OK`: The request was successful.

**Example Response:**

```json
[
  {
    "id": "a7b7b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3b",
    "name": "Cash",
    "balance": 1500.75,
    "isActive": true,
    "createdAt": "2023-10-27T10:00:00+00:00",
    "updatedAt": "2023-10-27T10:00:00+00:00"
  },
  {
    "id": "c3e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3c",
    "name": "Savings",
    "balance": 5000.00,
    "isActive": true,
    "createdAt": "2023-10-27T10:00:00+00:00",
    "updatedAt": "2023-10-27T10:00:00+00:00"
  }
]
```

### `PATCH /api/v1/accounts/{id}`

Updates account details. Body is **name** and **description** only (no `code`; identity is the UUID).

### `GET /api/v1/accounts/{id}`

Retrieves a single account by its ID.

**Parameters:**

-   `id` (string, required): The unique identifier of the account.

**Responses:**

-   `200 OK`: The request was successful.
-   `404 Not Found`: The specified account does not exist.

---

## Expense

The Expense context manages all expenses.

### `GET /api/v1/expenses/health-check`

Performs a health check of the Expense context. This endpoint does not require authentication.

**Responses:**

-   `200 OK`: The service is healthy.

**Example Response:**

```json
{
  "status": 200
}
```

### `PUT /api/v1/expenses/enter`

Enters a new expense.

**Request Body:**

```json
{
  "id": "d4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3d",
  "amount": 10000,
  "type": "services",
  "accountId": "a7b7b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3b",
  "dueDate": "2023-11-15",
  "isActive": true,
  "description": "Monthly internet service",
  "residentUnitId": "e4b8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3e"
}
```

**Parameters:**

-   `id` (string, required): The unique identifier for the expense (UUID format).
-   `amount` (integer, required): The expense amount (in cents).
-   `type` (string, required): The unique identifier for the expense type (UUID format).
-   `accountId` (string, required): The ID of the account associated with the expense.
-   `dueDate` (string, required): The due date of the expense (format: `YYYY-MM-DD`).
-   `isActive` (boolean, optional): Whether the expense is active. Defaults to `true`.
-   `description` (string, optional): A description of the expense.
-   `residentUnitId` (string, optional): The ID of the resident unit associated with the expense.

**Responses:**

-   `201 Created`: The expense was created successfully.
-   `400 Bad Request`: The request was malformed or validation failed.

### `PUT /api/v1/expenses/enter-description`

Enters a new expense with a required description.

**Request Body:**

```json
{
  "id": "d4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3d",
  "amount": 10000,
  "type": "services",
  "accountId": "a7b7b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3b",
  "dueDate": "2023-11-15",
  "description": "Monthly internet service"
}
```

**Parameters:**

-   `id` (string, required): The unique identifier for the expense (UUID format).
-   `amount` (integer, required): The expense amount (in cents).
-   `type` (string, required): The unique identifier for the expense type (UUID format).
-   `accountId` (string, required): The ID of the account associated with the expense.
-   `dueDate` (string, required): The due date of the expense (format: `YYYY-MM-DD`).
-   `description` (string, required): A description of the expense.

**Responses:**

-   `201 Created`: The expense was created successfully.
-   `400 Bad Request`: The request was malformed or validation failed.

### `GET /api/v1/expenses`

Retrieves a list of all expenses. The `type` field now returns a complete Expense Type Object.

**Responses:**

-   `200 OK`: The request was successful.

**Example Response:**

```json
[
  {
    "id": "0e45a25e-6857-40f5-86ae-b1031bd51c3f",
    "amount": 9000,
    "description": "Robert telf. 555-313131 (October 2025)",
    "dueDate": "2025-10-09 00:00:00",
    "paidAt": null,
    "createdAt": "2025-10-15 22:32:02",
    "residentUnitId": null,
    "type": {
      "id": "f2266caa-0edf-4403-a1dd-d81e9a05c430",
      "code": "MR1GE",
      "name": "MANUTENCAO_GERAL",
      "distributionMethod": "EQUAL",
      "description": "Pequenos reparos (hidráulica, elétrica em áreas comuns, chaveiro, etc.)."
    },
    "account": {
      "id": "6509f512-11f6-4f39-8457-e5e2ad9e221f",
      "code": "TRE23UY",
      "name": "Conta Principal",
      "description": "Esta é a conta principal do condominio, utilizada para gastos correntes.",
      "isActive": true
    },
    "recurringExpense": "c9e67e09-84ca-4c73-8f3d-6377d6d852db"
  }
]
```

#### Expense Type Object

The `type` field, when returned as a full object, has the following structure:

```json
{
  "id": "string",
  "name": "string",
  "code": "string",
  "distributionMethod": "string",
  "description": "string"
}
```

**Parameters:**

-   `id` (string): The unique identifier for the expense type (UUID format).
-   `name` (string): The name of the expense type.
-   `code` (string): A short code for the expense type.
-   `distributionMethod` (string): The method used for distributing the expense.
-   `description` (string): A description of the expense type.

### `GET /api/v1/expenses/{id}`

Retrieves a single expense by its ID.

**Parameters:**

-   `id` (string, required): The unique identifier of the expense.

**Responses:**

-   `200 OK`: The request was successful.
-   `404 Not Found`: The specified expense does not exist.

**Example Response:**

```json
{
  "id": "d4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3d",
  "amount": 10000,
  "type": {
      "id": "f2266caa-0edf-4403-a1dd-d81e9a05c430",
      "code": "MR1GE",
      "name": "MANUTENCAO_GERAL",
      "distributionMethod": "EQUAL",
      "description": "Pequenos reparos (hidráulica, elétrica em áreas comuns, chaveiro, etc.)."
  },
  "accountId": "a7b7b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3b",
  "dueDate": "2023-11-15",
  "isActive": true,
  "description": "Monthly internet service",
    "residentUnitId": "e4b8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3e"
  }
]
```

### `PATCH /api/v1/expenses/update/{id}`

Updates an expense.

**Parameters:**

-   `id` (string, required): The unique identifier of the expense to update.

**Request Body:**

```json
{
  "dueDate": "2023-11-20",
  "description": "Updated description"
}
```

**Parameters:**

-   `dueDate` (string, optional): The new due date of the expense (format: `YYYY-MM-DD`).
-   `description` (string, optional): The new description of the expense.

**Responses:**

-   `204 No Content`: The expense was updated successfully.
-   `400 Bad Request`: The request was malformed or validation failed.
-   `404 Not Found`: The specified expense does not exist.

### `PATCH /api/v1/expenses/compensate/{id}`

Compensates an expense.

**Parameters:**

-   `id` (string, required): The unique identifier of the expense to compensate.

**Request Body:**

```json
{
  "amount": 5000
}
```

**Parameters:**

-   `amount` (integer, optional): The amount to compensate. If not provided, the full amount of the expense will be compensated.

**Responses:**

-   `204 No Content`: The expense was compensated successfully.
-   `404 Not Found`: The specified expense does not exist.
-   `409 Conflict`: The expense cannot be compensated in its current state.

### `PATCH /api/v1/expenses/payed/{id}`

Marks an expense as payed.

**Parameters:**

-   `id` (string, required): The unique identifier of the expense to mark as payed.

**Responses:**

-   `204 No Content`: The expense was marked as payed successfully.
-   `404 Not Found`: The specified expense does not exist.

### `GET /api/v1/expenses/date-range/{year}/{month}`

Retrieves a list of active expenses for a given month and year. The `type` field now returns a complete Expense Type Object.

**Parameters:**

-   `year` (integer, required): The year to filter by.
-   `month` (integer, required): The month to filter by.

**Responses:**

-   `200 OK`: The request was successful.

**Example Response:**

```json
[
  {
    "id": "1adab14f-7101-46fa-9f50-876126178324",
    "amount": 108050,
    "description": "Facility BH (October)",
    "dueDate": "2025-10-02 00:30:00",
    "paidAt": null,
    "createdAt": "2025-10-18 02:33:21",
    "residentUnitId": null,
    "type": {
        "id": "f2266caa-0edf-4403-a1dd-d81e9a05c430",
        "code": "MR1GE",
        "name": "MANUTENCAO_GERAL",
        "distributionMethod": "EQUAL",
        "description": "Pequenos reparos (hidráulica, elétrica em áreas comuns, chaveiro, etc.)."
    },
    "account": {
        "id": "6509f512-11f6-4f39-8457-e5e2ad9e221f",
        "code": "TRE23UY",
        "name": "Conta Principal",
        "description": "Esta é a conta principal do condominio, utilizada para gastos correntes.",
        "isActive": true
    },
    "recurringExpense": "79897837-2575-4830-b6c4-a42da653e413"
  }
]
```

### `GET /api/v1/expenses/date-range-recurring/{year}/{month}`

Retrieves a list of inactive expenses for a given month and year.

**Parameters:**

-   `year` (integer, required): The year to filter by.
-   `month` (integer, required): The month to filter by.

**Responses:**

-   `200 OK`: The request was successful.

**Example Response:**

```json
[
  {
    "id": "d4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3d",
    "amount": 10000,
    "type": "services",
    "accountId": "a7b7b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3b",
    "dueDate": "2023-11-15",
    "isActive": false,
    "description": "Monthly internet service",
    "residentUnitId": "e4b8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3e"
  }
]
```

### `GET /api/v1/expense-types`

Retrieves a list of all expense types.

**Responses:**

-   `200 OK`: The request was successful.

**Example Response:**

```json
[
  "services",
  "maintenance",
  "supplies"
]
```

### `PUT /api/v1/recurring-expenses/create`

Creates a new recurring expense.

**Request Body:**

```json
{
  "id": "5509f512-11f6-4f39-8457-e5e2ad9e225f",
  "amount": 0,
  "type": "f2266caa-0edf-4403-a1dd-d81e9a05c430",
  "accountId": "6509f512-11f6-4f39-8457-e5e2ad9e221f",
  "dueDay": 14,
  "monthsOfYear": [1,2,3,4,5,6,7,8,9,10,11,12],
  "description": "Conta da Cemig, valor variável",
  "hasPredefinedAmount": false
}
```

**Parameters:**

-   `id` (string, required): The unique identifier for the recurring expense (UUID format).
-   `amount` (integer, required): The expense amount (in cents).
-   `type` (string, required): The type of expense (UUID format).
-   `accountId` (string, required): The ID of the account associated with the expense.
-   `dueDay` (integer, required): The day of the month the expense is due.
-   `monthsOfYear` (array, required): An array of months in which the expense occurs (1-12).
-   `startDate` (string, required): The start date of the recurring expense (format: `YYYY-MM-DD`).
-   `endDate` (string, required): The end date of the recurring expense (format: `YYYY-MM-DD`).
-   `description` (string, optional): A description of the expense.
-   `notes` (string, optional): Additional notes about the expense.

**Responses:**

-   `201 Created`: The recurring expense was created successfully.
-   `400 Bad Request`: The request was malformed or validation failed.

### `PATCH /api/v1/recurring-expenses/{id}`

Updates a recurring expense.

**Parameters:**

-   `id` (string, required): The unique identifier of the recurring expense to update.

**Request Body:**

```json
{
  "amount": 12000,
  "type": "utilities",
  "dueDay": 20,
  "monthsOfYear": [1, 4, 7, 10],
  "startDate": "2024-01-01",
  "endDate": "2024-12-31",
  "description": "Quarterly electricity bill",
  "notes": "Updated notes"
}
```

**Parameters:**

-   `amount` (integer, optional): The new expense amount (in cents).
-   `type` (string, optional): The new type of expense (UUID format).
-   `dueDay` (integer, optional): The new day of the month the expense is due.
-   `monthsOfYear` (array, optional): The new array of months in which the expense occurs.
-   `startDate` (string, optional): The new start date of the recurring expense (format: `YYYY-MM-DD`).
-   `endDate` (string, optional): The new end date of the recurring expense (format: `YYYY-MM-DD`).
-   `description` (string, optional): The new description of the expense.
-   `notes` (string, optional): New additional notes about the expense.

**Responses:**

-   `204 No Content`: The recurring expense was updated successfully.
-   `400 Bad Request`: The request was malformed or validation failed.
-   `404 Not Found`: The specified recurring expense does not exist.

### `DELETE /api/v1/recurring-expenses/{id}`

Deletes a recurring expense.

**Parameters:**

-   `id` (string, required): The unique identifier of the recurring expense to delete.

**Responses:**

-   `204 No Content`: The recurring expense was deleted successfully.
-   `404 Not Found`: The specified recurring expense does not exist.

---

## Income

The Income context manages all incomes.

### `PUT /api/v1/incomes/enter`

Enters a new income.

**Request Body:**

```json
{
  "id": "1f0b8de4-809c-4586-aacd-254d0fde6eba",
  "residentUnitId": "674424a7-6009-42c0-a2da-6cc21a542bbd",
  "amount": 132000,
  "type": "6ed40f15-07a9-416a-99cf-bbb58348f4fd",
  "dueDate": "2025-10-21",
  "description": "Condominio de outubro"
}
```

**Parameters:**

-   `id` (string, required): The unique identifier for the income (UUID format).
-   `residentUnitId` (string, required): The ID of the resident unit associated with the income (UUID format).
-   `amount` (integer, required): The income amount (in cents).
-   `type` (string, required): The type of income (UUID format).
-   `dueDate` (string, required): The due date of the income (format: `YYYY-MM-DD`).
-   `description` (string, optional): A description of the income.

**Responses:**

-   `201 Created`: The income was created successfully.
-   `400 Bad Request`: The request was malformed or validation failed.

### `PATCH /api/v1/incomes/update/{id}`

Updates an income.

**Parameters:**

-   `id` (string, required): The unique identifier of the income to update.

**Request Body:**

```json
{
  "dueDate": "2023-11-05",
  "description": "Updated rent description"
}
```

**Parameters:**

-   `dueDate` (string, optional): The new due date of the income (format: `YYYY-MM-DD`).
-   `description` (string, optional): The new description of the income.

**Responses:**

-   `204 No Content`: The income was updated successfully.
-   `400 Bad Request`: The request was malformed or validation failed.
-   `404 Not Found`: The specified income does not exist.

### `GET /api/v1/incomes/date-range/{year}/{month}`

Retrieves a list of incomes for a given month and year.

**Parameters:**

-   `year` (integer, required): The year to filter incomes by.
-   `month` (integer, required): The month to filter incomes by.

**Responses:**

-   `200 OK`: The request was successful.

**Example Response:**

```json
[
  {
    "amount": 132000,
    "residentUnitId": "674424a7-6009-42c0-a2da-6cc21a542bbd",
    "type": {
      "id": "6ed40f15-07a9-416a-99cf-bbb58348f4fd",
      "name": "Condominio",
      "code": "CON",
      "description": "Cuota de condominio"
    },
    "dueDate": "2025-10-21",
    "description": "Condominio de outubro"
  }
]
```

### `GET /api/v1/incomes`

Retrieves a list of all incomes.

**Responses:**

-   `200 OK`: The request was successful.

**Example Response:**

```json
[
  {
    "amount": 132000,
    "residentUnitId": "674424a7-6009-42c0-a2da-6cc21a542bbd",
    "type": {
      "id": "6ed40f15-07a9-416a-99cf-bbb58348f4fd",
      "name": "Condominio",
      "code": "CON",
      "description": "Cuota de condominio"
    },
    "dueDate": "2025-10-21",
    "description": "Condominio de outubro"
  }
]
```

---

## Gas

The Gas context manages gas readings and price calculations.

### `PUT /api/v1/gas/price`

Calculates and defines the gas price based on the total bill amount.

**Request Body:**

```json
{
  "billAmountInCents": 51000
}
```

**Parameters:**

-   `billAmountInCents` (integer, required): The total amount of the gas bill in cents.

**Responses:**

-   `201 Created`: The gas price was calculated and defined successfully.
-   `400 Bad Request`: The request was malformed or validation failed.

### `GET /api/v1/gas/price`

Retrieves the current gas price per m³.

**Responses:**

-   `200 OK`: The price was found successfully.
-   `404 Not Found`: The gas price has not been defined yet.

**Example Response (Success):**

```json
{
    "price_per_m3_in_cents": 587
}
```

**Example Response (Error):**

```json
{
    "class": "App\\Context\\Gas\\Domain\\Exception\\GasPriceNotFoundException",
    "code": 404,
    "message": "O preço do gás ainda não foi definido."
}
```

### `PUT /api/v1/gas/reading`

Records a new gas reading for a specific resident unit and period.

**Request Body:**

```json
{
  "id": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a11",
  "residentUnitId": "a0eebc99-9c0b-4ef8-bb6d-6bb9bd380a12",
  "year": 2024,
  "month": 11,
  "reading": 150.7
}
```

**Parameters:**

-   `id` (string, required): The unique identifier for the gas reading (UUID format).
-   `residentUnitId` (string, required): The ID of the resident unit associated with the reading.
-   `year` (integer, required): The year of the reading.
-   `month` (integer, required): The month of the reading (1-12).
-   `reading` (float, required): The gas meter reading value.

**Responses:**

-   `201 Created`: The gas reading was recorded successfully.
-   `400 Bad Request`: The request was malformed or validation failed.

---

## Resident Unit

The Resident Unit context manages resident units and their occupants.

### `GET /api/v1/resident-unit/health-check`

Performs a health check of the Resident Unit context. This endpoint does not require authentication.

**Responses:**

-   `200 OK`: The service is healthy.

**Example Response:**

```json
{
  "status": 200
}
```

### `PUT /api/v1/resident-unit/create`

Creates a new resident unit.

**Request Body:**

```json
{
  "id": "h4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3h",
  "unit": "Apartment 102",
  "idealFraction": 0.5,
  "notificationRecipients": [
    {
      "name": "Peter Jones",
      "email": "peter.jones@example.com"
    }
  ]
}
```

**Parameters:**

-   `id` (string, required): The unique identifier for the resident unit (UUID format).
-   `unit` (string, required): The name or number of the unit.
-   `idealFraction` (float, required): The ideal fraction of the resident unit.
-   `notificationRecipients` (array, optional): An array of notification recipients. Each recipient should be an object with `name` and `email` properties.

**Responses:**

-   `201 Created`: The resident unit was created successfully.
-   `400 Bad Request`: The request was malformed or validation failed.

### `PUT /api/v1/resident-unit/create-with-recipients`

Creates a new resident unit with recipients. This endpoint is very similar to `PUT /api/v1/resident-unit/create`.

**Request Body:**

```json
{
  "id": "h4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3h",
  "unit": "Apartment 102",
  "idealFraction": 0.5,
  "notificationRecipients": [
    {
      "name": "Peter Jones",
      "email": "peter.jones@example.com"
    }
  ]
}
```

**Parameters:**

-   `id` (string, required): The unique identifier for the resident unit (UUID format).
-   `unit` (string, required): The name or number of the unit.
-   `idealFraction` (float, required): The ideal fraction of the resident unit.
-   `notificationRecipients` (array, optional): An array of notification recipients. Each recipient should be an object with `name` and `email` properties.

**Responses:**

-   `201 Created`: The resident unit was created successfully.
-   `400 Bad Request`: The request was malformed or validation failed.

### `GET /api/v1/resident-unit/actives`

Retrieves a list of active resident units.

**Responses:**

-   `200 OK`: The request was successful.

**Example Response:**

```json
[
  {
    "id": "674424a7-6009-42c0-a2da-6cc21a542bbc",
    "unit": "AP-101",
    "idealFraction": 0.25787791,
    "isActive": true,
    "createdAt": "2025-06-21 00:59:01",
    "updatedAt": "2025-09-06 13:06:41",
    "notificationRecipients": [
      {
        "name": "Anna",
        "email": "anna@anna.com"
      },
      {
        "name": "Carol",
        "email": "carol@ufop.com.br"
      }
    ]
  },
  {
    "id": "674424a7-6009-42c0-a2da-6cc21a542bbd",
    "unit": "AP-201",
    "idealFraction": 0.18131761,
    "isActive": true,
    "createdAt": "2025-06-21 00:59:01",
    "updatedAt": null,
    "notificationRecipients": []
  },
  {
    "id": "674424a7-6009-42c0-a2da-6cc21a542bbe",
    "unit": "AP-301",
    "idealFraction": 0.19816931,
    "isActive": true,
    "createdAt": "2025-06-21 00:59:01",
    "updatedAt": null,
    "notificationRecipients": []
  },
  {
    "id": "674424a7-6009-42c0-a2da-6cc21a542bbf",
    "unit": "AP-401",
    "idealFraction": 0.18131761,
    "isActive": true,
    "createdAt": "2025-06-21 00:59:01",
    "updatedAt": "2025-09-24 20:02:39",
    "notificationRecipients": [
      {
        "name": "Andréa",
        "email": "andrea.trt@email.com.br"
      },
      {
        "name": "Andrea",
        "email": "outro@email.com"
      },
      {
        "name": "Andrea",
        "email": "ultimo@email.com"
      }
    ]
  },
  {
    "id": "4e4d638a-9d62-45f2-a114-b668f3928e17",
    "unit": "AP-501",
    "idealFraction": 0.18131761,
    "isActive": true,
    "createdAt": "2025-06-21 00:59:01",
    "updatedAt": null,
    "notificationRecipients": [
      {
        "name": "Inmobiliaria XYZ",
        "email": "admin@inmobiliaria.com"
      },
      {
        "name": "Orlando",
        "email": "orlando@email.com"
      }
    ]
  }
]
```

### `GET /api/v1/resident-unit/{id}`

Retrieves a single resident unit by its ID.

**Parameters:**

-   `id` (string, required): The unique identifier of the resident unit.

**Responses:**

-   `200 OK`: The request was successful.
-   `404 Not Found`: The specified resident unit does not exist.

### `PATCH /api/v1/resident-unit/{id}/ideal-fraction`

Updates the ideal fraction (`idealFraction`) for a resident unit.

**Parameters:**

-   `id` (string, required): The UUID of the resident unit.

**Request Body:**

```json
{
  "idealFraction": 0.08333333
}
```

**Responses:**

-   `200 OK`: Ideal fraction updated successfully.
-   `400 Bad Request`: Validation error (fraction <= 0 or invalid number).
-   `404 Not Found`: Resident unit not found.

### `PATCH /api/v1/resident-unit/{id}/recipients`

Appends a new notification recipient (name and email) to the resident unit.

**Parameters:**

-   `id` (string, required): The UUID of the resident unit.

**Request Body:**

```json
{
  "name": "Maria Silva",
  "email": "maria.silva@example.com"
}
```

**Responses:**

-   `200 OK`: Recipient appended successfully (returns empty body 200 OK).
-   `400 Bad Request`: Invalid recipient name or email.
-   `404 Not Found`: Resident unit not found.

---

## BillingPolicy

Monthly billing parameters (extra fee, reserve fund, syndic share, gas price) keyed by **target slip month** (`YYYY-MM`). Source of truth for slip generation; append-only events with materialized snapshots.

**Full backend specification:** [docs/BACKEND_BILLING_POLICY.md](docs/BACKEND_BILLING_POLICY.md)

### `PUT /api/v1/billing-policy/months/{targetMonth}`

Records parameters for one month (emits `MonthlyBillingParametersRecorded`).

**Request Body:**

```json
{
  "extra_fee_per_unit_cents": 25000,
  "reserve_fund_per_unit_cents": 9370,
  "syndic_share_total_cents": 60000,
  "syndic_allocation_rule": "equal_parts",
  "gas_price_per_m3_cents": 2600
}
```

**Responses:**

-   `201 Created`: Event persisted and snapshot updated.
-   `400 Bad Request`: Validation failed.

### `GET /api/v1/billing-policy/resolve?targetMonth=YYYY-MM`

Returns **resolved** parameters for the month (explicit snapshot or inherited from the latest prior month).

**Example Response:**

```json
{
  "target_month": "2026-04",
  "source_month": "2026-01",
  "explicit": false,
  "extra_fee_per_unit_cents": 25000,
  "reserve_fund_per_unit_cents": 9370,
  "syndic_share_total_cents": 60000,
  "syndic_allocation_rule": "equal_parts",
  "gas_price_per_m3_cents": 2600,
  "recorded_at": "2026-01-10T12:00:00+00:00"
}
```

### Slip generation integration

When billing policy snapshots exist, `POST /api/v1/slips/generation` **must** resolve parameters via `GET /billing-policy/resolve` for the same `targetMonth`. Client-supplied `extraFee` / `reserveFund` are legacy and should be ignored if they differ.

---

## Slip

The Slip context manages the generation and sending of slips.

### `POST /api/v1/slips/generation`

Generates slips for a specific target month.

**Request Body:**

```json
{
  "targetMonth": "2026-03",
  "force": false,
  "extraFee": 10000,
  "reserveFund": 5000
}
```

**Parameters:**

-   `targetMonth` (string, required): The target month for slip generation (format: `YYYY-MM`).
-   `force` (boolean, optional): Whether to force regeneration of slips if they already exist for the target month. Defaults to `false`.
-   `extraFee` (integer, optional): Extra fee amount in cents (minor currency units).
-   `reserveFund` (integer, optional): Reserve fund amount in cents (minor currency units).

**Responses:**

-   `201 Created`: Slips generated successfully. Returns an array or list of generated slip UUIDs.
-   `400 Bad Request`: Validation error or invalid month format.
-   `409 Conflict`: Period already closed or slips already exist and `force` is `false`.

### `GET /api/v1/slips/by-month`

Retrieves all slips for a target month.

**Query Parameters:**

-   `targetMonth` (string, required): Format `YYYY-MM`.

**Responses:**

-   `200 OK`: Returns an array of slip objects including resident unit details and payment status.

**Example Response:**

```json
[
  {
    "id": "e4b8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3e",
    "amount": 54200,
    "status": "pending",
    "dueDate": "2026-03-10",
    "description": "Boleto de condomínio 2026-03",
    "createdAt": "2026-03-01 08:00:00",
    "residentUnit": {
      "id": "u4b8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3u",
      "unit": "101",
      "idealFraction": 0.0833
    }
  }
]
```

### `POST /api/v1/periods/{targetMonth}/close`

Closes the accounting period for the specified month, locking all associated slips and preventing further expense/income alterations for that period.

**Path Parameters:**

-   `targetMonth` (string, required): Month to close in `YYYY-MM` format.

**Responses:**

-   `200 OK`: Period closed successfully (`{"message": "Period closed successfully."}`).
-   `400 Bad Request`: Invalid month format.
-   `409 Conflict`: Period is already closed.
-   `422 Unprocessable Entity`: No slips found to close for the specified period.

### `POST /api/v1/slips/bulk-send`

Sends multiple slips in bulk.

**Request Body:**

```json
{
  "slip_ids": [
    "s4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3s",
    "t4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3t"
  ]
}
```

**Parameters:**

-   `slip_ids` (array, required): An array of slip IDs to send.

**Responses:**

-   `202 Accepted`: The request to send the slips in bulk was accepted.
-   `400 Bad Request`: The request was malformed or validation failed.

### `PATCH /api/v1/slips/send/{id}`

Sends a slip to the recipients.

**Parameters:**

-   `id` (string, required): The unique identifier of the slip to send.

**Responses:**

-   `202 Accepted`: The request to send the slip was accepted.
-   `404 Not Found`: The specified slip does not exist.
-   `409 Conflict`: The slip cannot be sent in its current state.

### `PATCH /api/v1/slips/pay/{id}`

Marks a slip as paid.

**Parameters:**

-   `id` (string, required): The unique identifier of the slip to mark as paid.

**Responses:**

-   `202 Accepted`: The request to mark the slip as paid was accepted.
-   `404 Not Found`: The specified slip does not exist.
-   `409 Conflict`: The slip cannot be marked as paid in its current state.

---

## User

The User context manages users, authentication, and authorization.

### `GET /api/v1/users/health-check`

Performs a health check of the User context. This endpoint does not require authentication.

**Responses:**

-   `200 OK`: The service is healthy.

**Example Response:**

```json
{
  "status": 200
}
```

### `POST /api/v1/users/register`

Registers a new user.

**Request Body:**

```json
{
  "id": "w4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3w",
  "name": "New User",
  "email": "new.user@example.com",
  "password": "secure-password",
  "residentUnitId": "e4b8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3e"
}
```

**Parameters:**

-   `id` (string, required): The unique identifier for the new user (UUID format).
-   `name` (string, required): The name of the user.
-   `email` (string, required): The email address of the user.
-   `password` (string, required): The password for the new user.
-   `residentUnitId` (string, optional): The ID of the resident unit to associate with the user.

**Responses:**

-   `201 Created`: The user was registered successfully.
-   `400 Bad Request`: The request was malformed or validation failed.
-   `409 Conflict`: A user with the specified email already exists.

### `GET /api/v1/users/activate/{userId}/{token}`

Activates a user account. This endpoint is typically used by clicking a link in an activation email and does not require an Authorization header.

**Parameters:**

-   `userId` (string, required): The unique identifier of the user to activate.
-   `token` (string, required): The activation token.

**Responses:**

-   `200 OK`: The user account was activated successfully.

-   `400 Bad Request`: The activation token is invalid or has expired.
-   `404 Not Found`: The specified user does not exist.

### `POST /api/v1/login_check`

Authenticates a user and returns a JWT token.

**Request Body:**

```json
{
  "username": "john.doe@example.com",
  "password": "password"
}
```

**Parameters:**

-   `username` (string, required): The user's email address.
-   `password` (string, required): The user's password.

**Responses:**

-   `200 OK`: Authentication was successful.
-   `401 Unauthorized`: Invalid credentials.

**Example Response:**

```json
{
  "message": "Login successful.",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c"
}
```

### `POST /api/v1/users/password-reset-request`

Requests a password reset for a user.

**Request Body:**

```json
{
  "email": "john.doe@example.com"
}
```

**Parameters:**

-   `email` (string, required): The email address of the user requesting the password reset.

**Responses:**

-   `200 OK`: The request was received. For security reasons, the response is the same whether the email exists in the system or not.

### `POST /api/v1/users/reset-password/{userId}/{token}`

Resets a user's password. This endpoint is typically used by clicking a link in a password reset email and does not require an Authorization header.

**Parameters:**

-   `userId` (string, required): The unique identifier of the user.
-   `token` (string, required): The password reset token.

**Request Body:**

```json
{
  "newPassword": "new-secure-password"
}
```

**Parameters:**

-   `newPassword` (string, required): The new password.

**Responses:**

-   `200 OK`: The password was reset successfully.
-   `400 Bad Request`: The reset token is invalid, has expired, or the new password is invalid.
-   `404 Not Found`: The specified user does not exist.

### `PATCH /api/v1/users/change-password`

Changes the password for the currently authenticated user.

**Request Body:**

```json
{
  "oldPassword": "current-password",
  "newPassword": "new-secure-password"
}
```

**Parameters:**

-   `oldPassword` (string, required): The user's current password.
-   `newPassword` (string, required): The new password.

**Responses:**

-   `200 OK`: The password was changed successfully.
-   `400 Bad Request`: The old password was incorrect or the new password is invalid.
-   `401 Unauthorized`: The user is not authenticated.

### `GET /api/v1/users/me`

Retrieves the profile of the currently authenticated user based on their JWT token. Available to all authenticated roles (`ROLE_USER`, `ROLE_SYNDIC`, `ROLE_ADMIN`).

**Responses:**

-   `200 OK`: Current user profile.
-   `401 Unauthorized`: Token missing or invalid.
-   `404 Not Found`: User not found.

**Example Response:**

```json
{
  "id": "u4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3u",
  "name": "John",
  "lastName": "Doe",
  "email": "john.doe@example.com",
  "roles": ["ROLE_USER"],
  "isActive": true,
  "residentUnit": {
    "id": "e4b8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3e",
    "unit": "101"
  }
}
```

### `GET /api/v1/users`

Retrieves a list of all users in the system. **Restricted to syndic/administrator accounts (`ROLE_SYNDIC` or `ROLE_ADMIN`)**. Regular residents (`ROLE_USER`) receive a `403 Forbidden` response.

**Responses:**

-   `200 OK`: The request was successful.
-   `403 Forbidden`: User does not have syndic or admin role.

**Example Response:**

```json
[
  {
    "id": "u4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3u",
    "name": "John Doe",
    "email": "john.doe@example.com",
    "roles": ["ROLE_USER"],
    "residentUnitId": "e4b8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3e"
  },
  {
    "id": "v4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3v",
    "name": "Jane Smith",
    "email": "jane.smith@example.com",
    "roles": ["ROLE_USER", "ROLE_ADMIN"],
    "residentUnitId": null
  }
]
```

### `GET /api/v1/users/{id}`

Retrieves a single user by their ID.

**Parameters:**

-   `id` (string, required): The unique identifier of the user.

**Responses:**

-   `200 OK`: The request was successful.
-   `404 Not Found`: The specified user does not exist.

**Example Response:**

```json
{
  "id": "u4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3u",
  "name": "John Doe",
  "email": "john.doe@example.com",
  "roles": ["ROLE_USER"],
  "residentUnitId": "e4b8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3e"
}
```

### `PUT /api/v1/users/{id}`

Updates a user's profile information.

**Parameters:**

-   `id` (string, required): The unique identifier of the user to update.

**Request Body:**

```json
{
  "name": "Johnathan",
  "lastName": "Doe",
  "gender": "male",
  "phoneNumber": "1234567890"
}
```

**Parameters:**

-   `name` (string, required): The user's first name.
-   `lastName` (string, required): The user's last name.
-   `gender` (string, required): The user's gender.
-   `phoneNumber` (string, required): The user's phone number.

**Responses:**

-   `204 No Content`: The user was updated successfully.
-   `400 Bad Request`: The request was malformed or validation failed.
-   `404 Not Found`: The specified user does not exist.

### `PUT /api/v1/users/{id}/resident-unit`

Links a resident unit to a user.

**Parameters:**

-   `id` (string, required): The unique identifier of the user.

**Request Body:**

```json
{
  "residentUnitId": "e4b8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3e"
}
```

**Parameters:**

-   `residentUnitId` (string, required): The unique identifier of the resident unit to link.

**Responses:**

-   `204 No Content`: The resident unit was linked successfully.
-   `400 Bad Request`: The request was malformed or validation failed.
-   `404 Not Found`: The specified user or resident unit does not exist.

### `DELETE /api/v1/users/{id}/resident-unit`

Unlinks a resident unit from a user.

**Parameters:**

-   `id` (string, required): The unique identifier of the user.

**Responses:**

-   `204 No Content`: The resident unit was unlinked successfully.
-   `404 Not Found`: The specified user does not exist.

**Example Response:**

```json
{
  "id": "e4b8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3e",
  "name": "Apartment 101",
  "recipients": [
    {
      "name": "John Doe",
      "email": "john.doe@example.com"
    }
  ]
}
```

### `PATCH /api/v1/resident-unit/{id}/recipients`

Appends a recipient to a resident unit.

**Parameters:**

-   `id` (string, required): The unique identifier of the resident unit.

**Request Body:**

```json
{
  "name": "Jane Doe",
  "email": "jane.doe@example.com"
}
```

**Parameters:**

-   `name` (string, required): The name of the recipient.
-   `email` (string, required): The email address of the recipient.

**Responses:**

-   `200 OK`: The recipient was appended successfully.
-   `404 Not Found`: The specified resident unit does not exist.


**Example Response:**

```json
{
  "id": "e4e8b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3e",
  "unit": "Apto 101",
  "recipients": [
    {
      "name": "John Doe",
      "email": "john.doe@example.com"
    },
    {
      "name": "Jane Doe",
      "email": "jane.doe@example.com"
    }
  ]
}
```

---

## Ledger

The Ledger context coordinates accounting movements across accounts, expenses, and incomes.

### `GET /api/v1/ledger/movements/{year}/{month}`

Retrieves unified ledger movements for a specific month, optionally filtered by account.

**Parameters:**

-   `year` (integer, in path, required): Year (e.g. 2026).
-   `month` (integer, in path, required): Month 1-12.
-   `accountId` (string, in query, optional): UUID to filter movements for a specific financial account.

**Responses:**

-   `200 OK`: Ledger movements list sorted chronologically.
-   `401 Unauthorized`: Missing or invalid token.

**Example Response:**

```json
{
  "month": "2026-03",
  "movements": [
    {
      "kind": "income",
      "occurredOn": "2026-03-05",
      "id": "2c29da0c-aaaa-bbbb-cccc-111111111111",
      "payload": {
        "id": "2c29da0c-aaaa-bbbb-cccc-111111111111",
        "amount": 55000,
        "description": "Taxa de Condomínio",
        "type": { "name": "Condomínio" }
      }
    },
    {
      "kind": "expense",
      "occurredOn": "2026-03-10",
      "id": "5a29da0c-aaaa-bbbb-cccc-222222222222",
      "payload": {
        "id": "5a29da0c-aaaa-bbbb-cccc-222222222222",
        "amount": 12500,
        "description": "Manutenção elevadores",
        "type": { "name": "Manutenção" }
      }
    }
  ]
}
```

---

## Setup

The Setup context provides endpoints for initializing condominium balances and configuration during onboarding or statement reconciliation.

### `POST /api/v1/setup/initial-balances/preview`

Generates an initial balance preview from statement or CSV reconciliation drafts.

**Request Body:**

```json
{
  "statementPeriod": "2026-01",
  "draftAccounts": [
    {
      "accountId": "a7b7b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3b",
      "suggestedBalanceCents": 150000
    }
  ]
}
```

**Responses:**

-   `200 OK`: Reconciliation preview with validated balances and any discrepancies.
-   `400 Bad Request`: Invalid statement period or draft format.

### `POST /api/v1/setup/initial-balances/confirm`

Confirms and sets opening balances in bulk across multiple accounts.

**Request Body:**

```json
{
  "balances": [
    {
      "accountId": "a7b7b3f0-6b7a-4f2a-8b8b-3b3b3b3b3b3b",
      "amountCents": 150000,
      "initialDate": "2026-01-01"
    }
  ]
}
```

**Responses:**

-   `200 OK`: Initial balances set and journaled successfully.
-   `400 Bad Request`: Validation failure.
