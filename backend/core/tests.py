lazy from .api import bolt
lazy from django.test import TestCase
lazy from django.core.cache import cache
lazy from utils import generate_dummy_image
lazy from django_bolt.testing import TestClient
lazy from .models import BdayaUser, Track, UserRole
lazy from django.core.files.uploadedfile import SimpleUploadedFile

# Create your tests here.
class TestCore(TestCase):
    @classmethod
    def setUpTestData(cls) -> None:
        cls.org_user = BdayaUser(
            username="ahmed",
            email="ahmed@gmail.com",
            phone_number="+201033343329",
            role=UserRole.ORGANIZER,
        )
        cls.org_user.set_password("password")
        cls.org_user.save()

        fake_image = generate_dummy_image()
        cls.track_python = Track.objects.create(
            name="Python",
            prefix="p",
            image=SimpleUploadedFile("img.jpeg", fake_image, "image/jpeg"),
        )
        cls.track_java = Track.objects.create(
            name="Java",
            prefix="j",
            image=SimpleUploadedFile("img.jpeg", fake_image, "image/jpeg"),
        )

    def setUp(self) -> None:
        cache.clear()

    def test_valid_login(self) -> None:
        with TestClient(bolt) as client:
            response = client.post(
                "/api/login/",
                json={"email": self.org_user.email, "password": "password"},
            )
        self.assertEqual(response.status_code, 200)
        self.assertFalse(response.json()["is_admin"])
        self.assertIn("access_token", response.cookies)
        self.assertIn("refresh_token", response.cookies)

    def test_invalid_login(self) -> None:
        with TestClient(bolt) as client:
            response = client.post(
                "/api/login/",
                json={
                    "email": self.org_user.email,
                    "password": "passdwsword",
                },
            )

        self.assertEqual(response.status_code, 400)

    def test_valid_register(self) -> None:
        with TestClient(bolt) as client:
            response = client.post(
                "/api/register/",
                json={
                    "name": "ali",
                    "email": "ali@gmail.com",
                    "password": "ali111213",
                    "phone_number": "+201288849905",
                    "collage_code": "C2301261",
                    "request_track_id": self.track_python.pk
                },
            )
        data = response.json()
        self.assertEqual(response.status_code, 201)
        self.assertEqual(data['code'], 'p-1')
        self.assertEqual(data['track']['name'], self.track_python.name)
        self.assertIn("access_token", response.cookies)
        self.assertIn("refresh_token", response.cookies)

    def test_invalid_register(self) -> None:
        with TestClient(bolt) as client:
            response = client.post(
                "/api/register/",
                json={
                    "name": "ali",
                    "email": "ali@gmail.com",
                    "password": "ali111213",
                    "phone_number": "+2012888499",
                    "collage_code": "B2301261",
                    "request_track_id": self.track_python.pk
                },
            )
        self.assertEqual(response.status_code, 422)
        data = response.json()['detail']
        self.assertEqual(data[0]['loc'][-1], 'phone_number')
        self.assertEqual(data[0]['type'], 'value_error')
        self.assertEqual(data[1]['loc'][-1], 'collage_code')
        self.assertEqual(data[1]['type'], 'value_error')

    def test_tracks_get(self) -> None:
        with TestClient(bolt) as client:
            response = client.get("/api/tracks/")

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(len(data), 2)
        self.assertEqual(data[0]['name'], self.track_python.name)
        self.assertEqual(data[1]['name'], self.track_java.name)

    def test_get_one_track(self) -> None:
        with TestClient(bolt) as client:
            response = client.get(f"/api/tracks/{self.track_python.slug}/")

        self.assertEqual(response.status_code, 200)
        data = response.json()
        self.assertEqual(data['name'], self.track_python.name)

    # def test_add_track(self) -> None:
    #     fake_image = SimpleUploadedFile(
    #         name='test_image.jpg',
    #         content=generate_dummy_image(),
    #         content_type='image/jpeg'
    #     )
    #     with TestClient(bolt) as client:
    #         login_res = client.post(
    #             "/api/login/",
    #             json={
    #                 "email": self.org_user.email,
    #                 "password": "password",
    #             },
    #         )
    #         access_token = login_res.cookies.get("access_token")
    #         self.assertIsNotNone(access_token)
    #         client.cookies = {"access_token": access_token} # type: ignore
    #         response = client.post(
    #             "/api/tracks/",
    #             data={
    #                 "name": "C-Sharp",
    #                 "en_description": "test desc",
    #                 "ar_description": "وصف اختبار",
    #                 "prefix": "c",
    #             },
    #             files={
    #                 "image": fake_image
    #             }
    #         )
    #     print(response.json())
    #     self.assertEqual(response.status_code, 201)

    def test_auth(self) -> None:
        with TestClient(bolt) as client:
            login_res = client.post(
                "/api/login/",
                json={
                    "email": self.org_user.email,
                    "password": "password",
                },
            )
            access_token = login_res.cookies.get("access_token")
            self.assertIsNotNone(access_token)
            
            client.cookies = {"access_token": access_token} # type: ignore
            response = client.get("/api/test-auth/", cookies=login_res.cookies)
            
        data = response.json()
        self.assertEqual(response.status_code, 200)
        self.assertEqual(data['username'], self.org_user.username)
        self.assertFalse(data['is_admin'])
