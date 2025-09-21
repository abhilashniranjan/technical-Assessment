Project Installation
............................
step 1
npm install
............................
step 2
npm start
............................
or with PM2 (recommended for production):
pm2 start server.js
............................

Technical Assessment

📚 API Endpoints
1️⃣ Upload XLSX/CSV (Worker Thread)

POST POST http://localhost:3000/upload

Upload a CSV/XLSX file with policies.

Request: multipart/form-data → field name: file

✅ Example Response:

{
"status": "completed",
"result": {
"inserted": 1198,
"updated": 0,
"skipped": 0
}
}

2️⃣ Search Policy by Username

GET http://localhost:3000/policy/search?username=Lura Lucca

Search all policies linked to a given user’s first name.

✅ Example Response:

{
"policies": [
{
"_id": "68d062a9870f94a0fa902afe",
"policy_number": "YEEX9MOIBU7X",
"policy_start_date": "2018-11-01T18:30:00.000Z",
"policy_end_date": "2019-11-01T18:30:00.000Z",
"category": {
"category_name": "Commercial Auto"
},
"carrier": {
"company_name": "Integon Gen Ins Corp"
},
"user": {
"email": "madler@yahoo.ca",
"firstName": "Lura Lucca"
},
"agent": {
"name": "Alex Watson"
}
}
]
}

3️⃣ Aggregate Policies by User

GET http://localhost:3000/policy/aggregated-by-user

Groups all policies per user and returns aggregated info.
{
"aggregated": [
{
"policies": [
{
"policy_number": "EELB34QHPCUC",
"start": "2018-11-05T18:30:00.000Z",
"end": "2019-05-05T18:30:00.000Z"
}
],
"userId": "68d062b721f51f5072fbad95",
"firstName": "Joseph Brooks",
"email": "laird@hotmail.com",
"policyCount": 1
},
{
"policies": [
{
"policy_number": "D7Z4WJC3452R",
"start": "2018-04-13T18:30:00.000Z",
"end": "2019-04-13T18:30:00.000Z"
}
],
"userId": "68d062bb21f51f5072fbaec5",
"firstName": "Lou Petties",
"email": "mjewell@live.com",
"policyCount": 1
},
....................................etc..................
4 Schedule Message
POST POST http://localhost:3000/schedule-message

Request
{
"message": "Meeting reminder",
"day": "Monday",
"time": "14:30"
}

Response
{
"success": true,
"data": {
"message": "Meeting reminder",
"day": "Monday",
"time": "14:30",
"sent": false,
"\_id": "68d0669b57e164597cc30352",
"\_\_v": 0
}
}
