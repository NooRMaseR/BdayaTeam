lazy from .api import bolt
lazy from core.api import bolt as core_bolt
lazy from datetime import timedelta
lazy from django.utils import timezone
lazy from django.core.cache import cache
lazy from django_bolt.testing import TestClient
lazy from django.test import TransactionTestCase
lazy from django.core.files.uploadedfile import SimpleUploadedFile

lazy from core.models import BdayaUser, Track, UserRole

lazy from technical.models import Task
lazy from utils import decompress_zstd, generate_dummy_image


# Create your tests here.

class TestTechnical(TransactionTestCase):
    
    def setUp(self) -> None:
        cache.clear()
        
        self.track_python = Track.objects.create(name="Python", prefix="p")
        self.track_java = Track.objects.create(name="Java", prefix="j")
        
        self.tech_user = BdayaUser(
            username="ahmed",
            role=UserRole.TECHNICAL,
            phone_number="+201088876690",
            email="ahmed@gmail.com",
            track=self.track_python
        )
        self.tech_user.set_password("password")
        self.tech_user.save()
        
        self.org_user = BdayaUser(
            username="ali",
            role=UserRole.ORGANIZER,
            phone_number="+201288876690",
            email="ali@gmail.com"
        )
        self.org_user.set_password("password")
        self.org_user.save()
        
        tasks = [
            Task(
                task_number=i,
                track=self.track_python,
                expires_at=timezone.now() + timedelta(days=i),
                description=f"test description for task {i}"
            ) for i in range(1, 6)
        ]
        self.created_tasks = Task.objects.bulk_create(tasks)
        
        with TestClient(core_bolt) as client:
            client.post(
                "/api/register/",
                json= {
                    "name": "John Doe",
                    "email": "john@example.com",
                    "collage_code": "C2302986",
                    "request_track_id": self.track_python.pk,
                    "phone_number": "+201100093367"
                }
            )
            client.post(
                "/api/register/",
                json=dict(
                    name="nader Doe",
                    email="nader@example.com",
                    collage_code="C2312986",
                    request_track_id=self.track_python.pk,
                    phone_number="+201200093367"
                )
            )
            client.post(
                "/api/register/",
                json=dict(
                    name="james Doe",
                    email="james@example.com",
                    collage_code="C2302976",
                    request_track_id=self.track_python.pk,
                    phone_number="+201100093377"
                )
            )
        
        self.member_user = BdayaUser.objects.get(email="john@example.com")

        self.fake_image = SimpleUploadedFile(
            "image.jpeg",
            generate_dummy_image(),
            "image/jpeg"
        )
        
        with TestClient(core_bolt) as client:
            login_res = client.post(
                "/api/login/",
                json = {
                    "email": self.member_user.email,
                    "password": f"{self.member_user.member.code}@{self.member_user.member.collage_code}", # type: ignore
                }
            )
            access_token = login_res.cookies.get("access_token")
            assert access_token is not None, "no token found"
            
            tokens = {"access_token": access_token}
            client.cookies = tokens
            
            payload = {
                "task_id": 2,
                "files": [
                    self.fake_image,
                    self.fake_image,
                ],
                "notes": "nice ?"
            }
            client.post("/api/member/tasks/", data=payload)
        cache.clear()
        
        
    def get_member_token(self):
        with TestClient(core_bolt) as client:
            login_res = client.post(
                "/api/login/",
                json = {
                    "email": self.member_user.email,
                    "password": f"{self.member_user.member.code}@{self.member_user.member.collage_code}", # type: ignore
                }
            )
        access_token = login_res.cookies.get("access_token")
        self.assertIsNotNone(access_token)
        return {"access_token": access_token}
        
    def get_org_token(self):
        with TestClient(core_bolt) as client:
            login_res = client.post(
                "/api/login/",
                json = {
                    "email": self.org_user.email,
                    "password": "password",
                }
            )
        access_token = login_res.cookies.get("access_token")
        self.assertIsNotNone(access_token)
        return {"access_token": access_token}
        
    def get_tech_token(self):
        with TestClient(core_bolt) as client:
            login_res = client.post(
                "/api/login/",
                json = {
                    "email": self.tech_user.email,
                    "password": "password",
                }
            )
        access_token = login_res.cookies.get("access_token")
        self.assertIsNotNone(access_token)
        return {"access_token": access_token}
        
    def test_get_all_tasks(self) -> None:
        token = self.get_tech_token()
        with TestClient(bolt) as client:
            client.cookies = token # type: ignore
            response = client.get("/api/technical/tasks/")
        
        self.assertEqual(response.status_code, 200)
        data = decompress_zstd(response.content)
        self.assertEqual(len(data), 5)
        self.assertEqual(max(data, key= lambda x: x['task_number'])['task_number'], 5)
        self.assertEqual(min(data, key= lambda x: x['task_number'])['task_number'], 1)

    def test_member_get_all_tasks(self) -> None:
        token = self.get_member_token()
        with TestClient(bolt) as client:
            client.cookies = token # type: ignore
            response = client.get("/api/technical/tasks/")
        
        self.assertEqual(response.status_code, 403)
        data = response.json()
        self.assertDictEqual(data, {"detail": 'Only Technicals Are Allowed'})
        
    def test_add_task(self) -> None:
        token = self.get_tech_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
                "/api/technical/tasks/",
                data={
                    "task_number": 6,
                    "expires_at": (timezone.now() + timedelta(days=1)).isoformat(),
                    "description": "a task"
                },
            )
        self.assertEqual(response.status_code, 201)
        
    def test_add_dublicated_task(self) -> None:
        token = self.get_tech_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
            "/api/technical/tasks/",
            data={
                "task_number": 5,
                "expires_at": (timezone.now() + timedelta(days=1)).isoformat(),
                "description": "a task"
            }
        )
        data = response.json()
        
        self.assertEqual(response.status_code, 400)
        self.assertTrue(data.get('task_number'))
        self.assertEqual(data['task_number'], "This task number already exists")
        
    def test_add_invalid_past_date_task(self) -> None:
        token = self.get_tech_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
                "/api/technical/tasks/",
                data={
                    "task_number": 6,
                    "expires_at": (timezone.now() - timedelta(days=1)).isoformat(),
                    "description": "a task"
                }
            )
        data = response.json()
        
        self.assertEqual(response.status_code, 422)
        self.assertTrue(data.get('detail'))
        self.assertEqual(data['detail'][0]['type'], "value_error")
        self.assertEqual(data['detail'][0]['msg'], "expires_at cannot be in the past")
    
    def test_get_one_task(self) -> None:
        token = self.get_tech_token()
        with TestClient(bolt) as client:
            client.cookies = token # type: ignore
            response = client.get(f"/api/technical/tasks/{self.created_tasks[0].pk}/")
        
        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertFalse(data['expired'])
        self.assertEqual(data['task_number'], 1)
        
    def test_update_task(self) -> None:
        token = self.get_tech_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.put(
                f"/api/technical/tasks/{self.created_tasks[1].pk}/",
                data={
                    "task_number": self.created_tasks[1].task_number,
                    "expires_at": (timezone.now() + timedelta(days=1)).isoformat(),
                    "description": "a task update"
                },
            )
        
            self.assertEqual(response.status_code, 204)
            check_response = client.get(f"/api/technical/tasks/{self.created_tasks[1].pk}/")
            
        data = check_response.json()
        
        self.assertEqual(check_response.status_code, 200)
        self.assertEqual(data['description'], "a task update")

    def test_delete_nonexistent_task(self) -> None:
        token = self.get_tech_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.delete("/api/technical/tasks/9999/")
        self.assertEqual(response.status_code, 404)

    def test_get_members_with_tasks(self) -> None:
        token = self.get_tech_token()
        with TestClient(bolt) as client:
            client.cookies = token # type: ignore
            response = client.get(f"/api/technical/members/{self.track_python.slug}/with-tasks/")
        
        self.assertEqual(response.status_code, 200)
        data = decompress_zstd(response.content)
        self.assertEqual(len(data), 3)

    def test_get_members_wrong_track_forbidden(self) -> None:
        token = self.get_tech_token()
        with TestClient(bolt) as client:
            client.cookies = token # type: ignore
            response = client.get(f"/api/technical/members/Java/with-tasks/")
        
        self.assertEqual(response.status_code, 403)
        self.assertIn("detail", response.json())
