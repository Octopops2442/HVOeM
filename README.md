# High Volume Outbound eMail (HVOeM)

This repository contains the code to send emails in bulk, this could be a marketing campaign or reminders.

## Tech Stack

| UI + Backend |   Job Queue    |  Worker  |     Storage     |
|--------------|----------------|----------|-----------------|
| Next.js      | BullMQ + Redis |  Node.js | In-Mem + SQLite |

## Design

The user uploads the CSV file containing receivers email address and details. The application then parses the CSV file, gets the fields for the user to write a personalised message to each individual in the CSV file. Once the user creates the message, subject and other parameters, the domain is selected and it is sent to the message queue where the workers send out the emails to the end users.

### Unique Campaign ID

The method to pick unique campaign IDs is given to the randomUUID() function. It generates values which are unlikely to collide.

### Concurrency

The number of workers are fixed and the users control the concurrency and the rate limit before each campaign. This is to avoid creating problems when too many workers are created, by giving the choice for concurrency it is much safer.

### Structure of sender CSV

The CSV file should be in the following format:

ReceiverEmail, Name, PhoneNumber, Company

### Structure of receiver CSV

The CSV file should be in the follow format:

SenderEmail, Domain, CreatedAt

### Structure of JSON object being stored in the queue

{
    to: "user@email.com",
    subject: "Hello {{name}}",
    body: "Hi {{name}}...",
    variables: { name: "John" },
    sender: "a@domain.com",
    campaignId: "uuid"
}

### Structure of sender reputation data

sender TEXT PRIMARY KEY,
domain TEXT,
sent INTEGER DEFAULT 0,
failed INTEGER DEFAULT 0,
bounced INTEGER DEFAULT 0,
complaints INTEGER DEFAULT 0,
cooldown DATETIME DEFAULT CURRENT_TIMESTAMP

### Structure of Domain activity data

domain_name VARCHAR(255) NOT NULL PRIMARY KEY,
dkim_private_key TEXT DEFAULT NULL,
daily_limit INTEGER DEFAULT 100,
current_count INTEGER DEFAULT 0,
last_used TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
status VARCHAR(20) DEFAULT 'active'

## Domain Rotation Strategy

### Email Reputation Score

In order to get a good domain reputation, we use a email reputation score to see if the email is good enough to send.

Score = 100 - ((Complaint Rate**2) * (Weight factor of complaints)) - (Bounce Rate * (Weight factor of bounce)) - (Failed Rate * (Weight factor of failure))

The complaint rate is squared to increase the penalty to the score, since email reputation is hard to gain and easy to lose.

## Personalised Email

In this application you can use the following patterns to replace the variables with the value:

{{Variable}}

If you a variable given in the CSV is empty, use the following way to ensure an empty value doesn't get used:

{{#if Variable}}........{{/if}}

If you want to give a personlised touch to every person, you can use the ai prompt method:

{{ai: prompt}}

But be careful since there is a limit to the number of prompts, also the prompt should be perfect not to give anything else.

## Hosting the application

SMTP host website: Ethreal
    Since it is a POC, ethereal is being used to send emails using fake accounts to fake receipients. In real world, this part would be using Amazon SES or 
Hosting app: Render