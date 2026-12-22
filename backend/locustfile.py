import random
from faker import Faker
from pprint import pprint
from locust import FastHttpUser, task, between

# class OrgUser(FastHttpUser):
#     weight = 1
#     wait_time = between(2, 5)
#     host="http://localhost/api"
#     TOKEN = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxIiwiZXhwIjoxNzgzMjk1NTk1LCJpYXQiOjE3ODMyNzAzOTUsImlzX3N0YWZmIjp0cnVlLCJpc19zdXBlcnVzZXIiOnRydWUsInVzZXJuYW1lIjoiYWRtaW4iLCJlbWFpbCI6ImFkbWluQGdtYWlsLmNvbSIsInJvbGUiOiJvcmdhbml6ZXIiLCJ0b2tlbl90eXBlIjoiYWNjZXNzIiwianRpIjoiODJlZGY4YjEtOTA1MS00NDBmLWFlZDQtMjc3ZTQ4N2Y5MWNmIn0.7ztPEU7wMAlOktGgIUwTGtAX6VwIfMG8vQqh-tE5ayo"
    
#     @task
#     def see_members(self):
#         self.client.get("/organizer/members/Python/", headers={"Authorization": self.TOKEN})

# class MemberUser(FastHttpUser):
#     weight = 250
#     wait_time = between(2, 5)
#     host="http://localhost/api"
#     TOKEN = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIzIiwiZXhwIjoxNzgzMjk1NjgzLCJpYXQiOjE3ODMyNzA0ODMsImlzX3N0YWZmIjpmYWxzZSwiaXNfc3VwZXJ1c2VyIjpmYWxzZSwidXNlcm5hbWUiOiJub29yIiwiZW1haWwiOiJub29yd25lNkBnbWFpbC5jb20iLCJyb2xlIjoibWVtYmVyIiwiY29kZSI6InAtMSIsInRva2VuX3R5cGUiOiJhY2Nlc3MiLCJqdGkiOiJhNWI2ZTkwNi1lMGNlLTQzMGUtOTNlZS0zNDAzYzQxNDFjNTIifQ.5VskCOjb54Lza_-J1krjmi-mkKAkG0CJmwmJqw8X6do"
    
#     @task
#     def see_tasks(self):
#         self.client.get(f"/member/tasks/", headers={"Authorization": self.TOKEN})
    
#     @task
#     def see_my_profile(self):
#         self.client.get(f"/member/profile/p-1/", headers={"Authorization": self.TOKEN})
    
# faker = Faker()

# class OrgBoltUser(FastHttpUser):
#     wait_time = between(2, 5)
#     host="https://localhost/api/"
#     TOKEN = "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiZXhwIjoxNzc2ODg1NjY4LCJpYXQiOjE3NzY4NjA0NjgsImp0aSI6ImVmODI0Y2QyMDQxYjQ1MGM4NmQ2MTc2NTYwNWE2MGM2IiwidXNlcl9pZCI6IjEwIiwicm9sZSI6Im9yZ2FuaXplciJ9._4RFUn1PNoQFdV4TighWdOn5YxjcuOJxsMNjxXQHslA"
    
#     @task
#     def see_track_members_FrontEnd(self):
#         self.client.get(f"/organizer/members/Frontend/", headers={"Authorization": self.TOKEN})
    
#     @task
#     def see_track_members_CCNA(self):
#         self.client.get(f"/organizer/members/CCNA/", headers={"Authorization": self.TOKEN})
    
#     @task
#     def see_track_members_Python(self):
#         self.client.get(f"/organizer/members/Python/", headers={"Authorization": self.TOKEN})
    
#     @task
#     def see_track_members_C_Sharp(self):
#         self.client.get(f"/organizer/members/C-Sharp/", headers={"Authorization": self.TOKEN})
    
#     @task
#     def see_track_members_Graphic(self):
#         self.client.get(f"/organizer/members/Graphic%20Design/", headers={"Authorization": self.TOKEN})
    
    # @task
    # def do_register(self):
    #     code = f"C{random.randint(1111111, 9999999)}"
    #     body = {
    #         "name": faker.user_name(),
    #         "email": faker.email(domain="gmail.com"),
    #         "collage_code": code,
    #         "phone_number": faker.numerify(text="+201#########"),
    #         "request_track_id": 1,
    #     }
    #     self.client.post(
    #         "register/", json=body, headers={"Content-Type": "application/json"}
    #     )

# class Technical(FastHttpUser):
#     wait_time = between(1, 3)
#     host = "https://localhost/en"
    
#     @task
#     def see_home_page(self):
#         self.client.get(f"", headers={"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiZXhwIjoxNzcxNTM3NTA5LCJpYXQiOjE3NzE1MTIzMDksImp0aSI6ImQ5NmVkY2E4MWM0YzRiYmU5MzlkZjFmNmFlM2I3ZWE1IiwidXNlcl9pZCI6IjMwMjYifQ.mJM9mrvN26weEPWfyuU2MizgbbyinlwdvXlvpzxIebE"})
    
#     @task
#     def see_home_role_page(self):
#         self.client.get(f"/technical/Python", headers={"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiZXhwIjoxNzcxNTM3NTA5LCJpYXQiOjE3NzE1MTIzMDksImp0aSI6ImQ5NmVkY2E4MWM0YzRiYmU5MzlkZjFmNmFlM2I3ZWE1IiwidXNlcl9pZCI6IjMwMjYifQ.mJM9mrvN26weEPWfyuU2MizgbbyinlwdvXlvpzxIebE"})
    
#     @task
#     def see_tasks_page(self):
#         self.client.get(f"/technical/Python/tasks", headers={"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJ0b2tlbl90eXBlIjoiYWNjZXNzIiwiZXhwIjoxNzcxNTM3NTA5LCJpYXQiOjE3NzE1MTIzMDksImp0aSI6ImQ5NmVkY2E4MWM0YzRiYmU5MzlkZjFmNmFlM2I3ZWE1IiwidXNlcl9pZCI6IjMwMjYifQ.mJM9mrvN26weEPWfyuU2MizgbbyinlwdvXlvpzxIebE"})
    

# class Member(FastHttpUser):
#     wait_time = between(2, 5)
#     host = "https://localhost:8443/en"
    
#     @task
#     def see_home_page(self):
#         self.client.get(f"/", headers={"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIzMDkxIiwiaWF0IjoxNzk3ODkzMTUzLCJvYXQiOjE3OTc4OTMxNTMsInZlciI6MCwicm9sZSI6Im1lbWJlciIsInVzZXJuYW1lIjoibm9vciB3bmUiLCJpc19zdXBlcnVzZXIiOmZhbHNlLCJjb2RlIjoicC0xMTY3IiwidHJhY2tfaWQiOjEsInRyYWNrX3NsdWciOiJweXRob24iLCJ0eXAiOiJhY2Nlc3MiLCJleHAiOjE3OTc5MTgzNTMsImp0aSI6ImM0NmM4ZDdkLWI0OTYtNDliMy04ZjIwLWIwY2E4MDlkMTYwZiJ9.9kARR2gUuy1Og6LwNRk0b7rEDrgHdv8mZ0LsVXvVCPE"})
    
#     @task
#     def see_home_role_page(self):
#         self.client.get(f"/member/python", headers={"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIzMDkxIiwiaWF0IjoxNzk3ODkzMTUzLCJvYXQiOjE3OTc4OTMxNTMsInZlciI6MCwicm9sZSI6Im1lbWJlciIsInVzZXJuYW1lIjoibm9vciB3bmUiLCJpc19zdXBlcnVzZXIiOmZhbHNlLCJjb2RlIjoicC0xMTY3IiwidHJhY2tfaWQiOjEsInRyYWNrX3NsdWciOiJweXRob24iLCJ0eXAiOiJhY2Nlc3MiLCJleHAiOjE3OTc5MTgzNTMsImp0aSI6ImM0NmM4ZDdkLWI0OTYtNDliMy04ZjIwLWIwY2E4MDlkMTYwZiJ9.9kARR2gUuy1Og6LwNRk0b7rEDrgHdv8mZ0LsVXvVCPE"})
    
#     @task
#     def see_my_profile_page(self):
#         self.client.get(f"/profile/p-1167", headers={"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIzMDkxIiwiaWF0IjoxNzk3ODkzMTUzLCJvYXQiOjE3OTc4OTMxNTMsInZlciI6MCwicm9sZSI6Im1lbWJlciIsInVzZXJuYW1lIjoibm9vciB3bmUiLCJpc19zdXBlcnVzZXIiOmZhbHNlLCJjb2RlIjoicC0xMTY3IiwidHJhY2tfaWQiOjEsInRyYWNrX3NsdWciOiJweXRob24iLCJ0eXAiOiJhY2Nlc3MiLCJleHAiOjE3OTc5MTgzNTMsImp0aSI6ImM0NmM4ZDdkLWI0OTYtNDliMy04ZjIwLWIwY2E4MDlkMTYwZiJ9.9kARR2gUuy1Og6LwNRk0b7rEDrgHdv8mZ0LsVXvVCPE"})
    
#     @task
#     def see_tasks_page(self):
#         self.client.get(f"/member/python/tasks", headers={"Authorization": "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIzMDkxIiwiaWF0IjoxNzk3ODkzMTUzLCJvYXQiOjE3OTc4OTMxNTMsInZlciI6MCwicm9sZSI6Im1lbWJlciIsInVzZXJuYW1lIjoibm9vciB3bmUiLCJpc19zdXBlcnVzZXIiOmZhbHNlLCJjb2RlIjoicC0xMTY3IiwidHJhY2tfaWQiOjEsInRyYWNrX3NsdWciOiJweXRob24iLCJ0eXAiOiJhY2Nlc3MiLCJleHAiOjE3OTc5MTgzNTMsImp0aSI6ImM0NmM4ZDdkLWI0OTYtNDliMy04ZjIwLWIwY2E4MDlkMTYwZiJ9.9kARR2gUuy1Og6LwNRk0b7rEDrgHdv8mZ0LsVXvVCPE"})
