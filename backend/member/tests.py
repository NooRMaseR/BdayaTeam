lazy from .api import bolt
lazy from core.api import bolt as core_bolt
lazy from django_bolt import status
lazy from datetime import timedelta
lazy from django.test import TestCase
lazy from django.utils import timezone
lazy from django.core.cache import cache
lazy from django_bolt.testing import TestClient
lazy from django.core.files.uploadedfile import SimpleUploadedFile

lazy from technical.models import Task
lazy from core.models import BdayaUser, Track, UserRole
lazy from utils import decompress_zstd, generate_dummy_image
lazy from .models import AllowedTrackFileExtention, ReciviedTask, ReciviedTaskFile

# Create your tests here.

class MemberTest(TestCase):
    
    @classmethod
    def setUpTestData(cls) -> None:
        cls.track_python = Track.objects.create(name="Python", prefix="p")
        AllowedTrackFileExtention.objects.create(track=cls.track_python, extensions=["jpg", "py"])
        
        tasks = [
            Task(
                task_number=i,
                track=cls.track_python,
                expires_at=timezone.now() + timedelta(days=i),
                description=f"test description for task {i}"
            ) for i in range(1, 6)
        ]
        
        cls.fake_image = SimpleUploadedFile(
            "image.jpeg",
            generate_dummy_image(),
            "image/jpeg"
        )
        
        Task.objects.bulk_create(tasks)
        with TestClient(core_bolt) as client:
            register_res = client.post(
                "/api/register/",
                json = {
                    "name":"John Doe",
                    "email":"john@example.com",
                    "collage_code":"C2302986",
                    "request_track_id":cls.track_python.pk,
                    "phone_number":"+201100093367"
                }
            )
            assert register_res.status_code == 201, f"Request fail ({register_res.status_code})"
        
        cls.user = BdayaUser.objects.select_related('member', 'track').get(email="john@example.com")
        
        cls.recived_task = ReciviedTask.objects.create(
            task_id=1,
            member=cls.user.member, # type: ignore
            track=cls.user.track,
            notes="no notes",
        )
        
        cls.tech_user = BdayaUser(
            username="ali",
            email="ali@gmail.com",
            phone_number="+201188893356",
            track=cls.track_python,
            role=UserRole.TECHNICAL
        )
        cls.tech_user.set_password("password")
        cls.tech_user.save()
        
        cls.org_user = BdayaUser(
            username="ahmed",
            email="ahmed@gmail.com",
            phone_number="+201188893756",
            role=UserRole.ORGANIZER
        )
        cls.org_user.set_password("password")
        cls.org_user.save()
        
        ReciviedTaskFile.objects.create(
            recivied_task=cls.recived_task,
            file=cls.fake_image
        )
        
    def setUp(self) -> None:
        cache.clear()
    
    def get_member_token(self):
        with TestClient(core_bolt) as client:
            login_res = client.post(
                "/api/login/",
                json = {
                    "email": self.user.email,
                    "password": f"{self.user.member.code}@{self.user.member.collage_code}", # type: ignore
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
        tokens = self.get_member_token()
        with TestClient(bolt) as client:
            client.cookies = tokens # type: ignore
            response = client.get("/api/member/tasks/")
        
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.headers.get("Content-Encoding"), "zstd")
        data = decompress_zstd(response.content)
        self.assertEqual(len(data), 4)
        self.assertEqual(max(data, key=lambda x: x['task_number'])['task_number'], 5)
        self.assertEqual(min(data, key=lambda x: x['task_number'])['task_number'], 2)

    def test_submit_valid_task(self) -> None:
        token = self.get_member_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
                "/api/member/tasks/",
                data={
                    "task_id": 3,
                    "notes": "nice ?"
                },
                files=[
                    ("files", self.fake_image),
                    ("files", self.fake_image),
                ]
            )
        self.assertEqual(response.status_code, 201)

    def test_submit_invalid_task(self) -> None:
        token = self.get_member_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
                "/api/member/tasks/",
                data={
                    "task_id": 6,
                    "notes": "nice ?"
                },
                files=[
                    ("files", self.fake_image),
                ]
            )
        self.assertEqual(response.status_code, 404)

    def test_submit_invalid_task_files(self) -> None:
        token = self.get_member_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
                "/api/member/tasks/",
                data={
                    "task_id": 2,
                    "notes": "nice ?"
                },
                files=[
                    ("files", SimpleUploadedFile(
                        "image.png",
                        generate_dummy_image(),
                        "image/png"
                    )),
                ]
            )
        self.assertEqual(response.status_code, 415)
    
    def test_submit_dublicated_task(self) -> None:
        token = self.get_member_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
                "/api/member/tasks/",
                data={
                    "task_id": 1,
                    "notes": "nice ?"
                },
                files=[
                    ("files", self.fake_image)
                ]
            )
        self.assertEqual(response.status_code, 400)
        self.assertIn("detail", response.json())

    def test_get_protected_task_file(self) -> None:
        token = self.get_member_token()
        with TestClient(bolt) as client:
            client.cookies = token # type: ignore
            response = client.get(f"/api/member/protected_media/tasks/{self.recived_task.pk}/")
        
        self.assertEqual(response.status_code, 200)
        self.assertIsNotNone(response.headers.get("Content-Type"))
        self.assertEqual(response.headers.get("Content-Type"), 'image/jpeg')

    def test_get_protected_task_file_from_unuthorized(self) -> None:
        with TestClient(bolt) as client:
            response = client.get(f"/api/member/protected_media/tasks/{self.recived_task.pk}/")
        
        self.assertEqual(response.status_code, status.HTTP_401_UNAUTHORIZED)
    
    def test_get_protected_task_file_from_another_user(self) -> None:
        with TestClient(core_bolt) as client:
            register_response = client.post(
                "/api/register/",
                json={
                    "name": "John Doe 2",
                    "email": "john2@example.com",
                    "collage_code": "C2301986",
                    "request_track_id": self.track_python.pk,
                    "phone_number": "+201200093367"
                }
            )
            
        self.assertEqual(register_response.status_code, 201)
        token = register_response.cookies.get("access_token")
        self.assertIsNotNone(token)
            
        with TestClient(bolt) as client:
            client.cookies = {"access_token": token} # type: ignore
            response = client.get(f"/api/member/protected_media/tasks/{self.recived_task.pk}/")
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
    
    def test_get_protected_task_file_from_tech(self) -> None:
        tokens = self.get_tech_token()
        with TestClient(bolt) as client:
            client.cookies = tokens # type: ignore
            response = client.get(f"/api/member/protected_media/tasks/{self.recived_task.pk}/")
        
        self.assertEqual(response.status_code, 200)
    
    def test_get_protected_task_file_from_org(self) -> None:
        tokens = self.get_org_token()
        with TestClient(bolt) as client:
            client.cookies = tokens # type: ignore
            response = client.get(f"/api/member/protected_media/tasks/{self.recived_task.pk}/")
        
        self.assertEqual(response.status_code, 200)
    
    def test_get_memeber_profile(self) -> None:
        tokens = self.get_member_token()
        with TestClient(bolt) as client:
            client.cookies = tokens # type: ignore
            response = client.get(f"/api/member/profile/{self.user.member.code}/") # type: ignore
        data = decompress_zstd(response.content)
        
        self.assertEqual(response.status_code, 200)
        self.assertEqual(data['absents'], 0)
        self.assertEqual(data['total_tasks_sent'], 1)
        self.assertEqual(data['missing_tasks'], 4)
        self.assertEqual(data['code'], self.user.member.code) # type: ignore
        self.assertEqual(data['status'], "normal")
        
    def test_get_memeber_profile_with_invalid_code(self) -> None:
        tokens = self.get_tech_token()
        with TestClient(bolt) as client:
            client.cookies = tokens # type: ignore
            response = client.get(f"/api/member/profile/pad/")
        
        self.assertEqual(response.status_code, 404)
        
    def test_get_memeber_profile_from_tech(self) -> None:
        tokens = self.get_tech_token()
        with TestClient(bolt) as client:
            client.cookies = tokens # type: ignore
            response = client.get(f"/api/member/profile/{self.user.member.code}/") # type: ignore
            
        data = decompress_zstd(response.content)
        
        self.assertEqual(response.status_code, 200)
        self.assertEqual(data['absents'], 0)
        self.assertEqual(data['total_tasks_sent'], 1)
        self.assertEqual(data['missing_tasks'], 4)
        self.assertEqual(data['code'], self.user.member.code) # type: ignore
        self.assertEqual(data['status'], "normal")
    
    def test_get_memeber_profile_from_org(self) -> None:
        tokens = self.get_org_token()
        with TestClient(bolt) as client:
            client.cookies = tokens # type: ignore
            response = client.get(f"/api/member/profile/{self.user.member.code}/") # type: ignore
        data = decompress_zstd(response.content)
        
        self.assertEqual(response.status_code, 200)
        self.assertEqual(data['absents'], 0)
        self.assertEqual(data['total_tasks_sent'], 1)
        self.assertEqual(data['missing_tasks'], 4)
        self.assertEqual(data['code'], self.user.member.code) # type: ignore
        self.assertEqual(data['status'], "normal")
        
    def test_get_editable_task(self) -> None:
        tokens = self.get_member_token()
        with TestClient(bolt) as client:
            client.cookies = tokens # type: ignore
            response = client.get(f"/api/member/edit-task/{self.recived_task.pk}/")
        data = response.json()
        
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(data['files']), 1)
        self.assertEqual(data['notes'], "no notes")
        self.assertFalse(data['signed'])
        self.assertFalse(data['task']['expired'])
        
    def test_edit_task(self) -> None:
        token = self.get_member_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.put(
                f"/api/member/edit-task/{self.recived_task.pk}/",
                data={
                    "notes": "okay ?"
                },
            )
            
            self.assertEqual(response.status_code, 204)
            
            response = client.get(f"/api/member/edit-task/{self.recived_task.pk}/")
        data = response.json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(data['files']), 1)
        self.assertEqual(data['notes'], "okay ?")
