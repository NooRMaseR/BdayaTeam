lazy from django_bolt import status
lazy from django.test import TestCase
lazy from django.core.cache import cache
lazy from django_bolt.testing import TestClient
lazy from .api import bolt
lazy from core.api import bolt as core_bolt

lazy from member.models import Member
lazy from core.models import Track, BdayaUser, UserRole

lazy from utils import decompress_zstd
lazy from .models import Attendance, AttendanceStatus, AttendanceAllowedDay, MemberEditType, SiteSetting


class OrganizerAPITests(TestCase):
    
    @classmethod
    def setUpTestData(cls) -> None:
        cls.user = BdayaUser(
            username="ahmed",
            role=UserRole.ORGANIZER,
            phone_number="+201088876690",
            email="ahmed@gmail.com"
        )
        
        cls.user.set_password("password")
        cls.user.save()
        
        
        cls.track_python = Track.objects.create(name="Python", prefix="p")
        cls.track_java = Track.objects.create(name="Java", prefix="j")
        
        
        cls.settings_data = SiteSetting.get_solo()
        cls.settings_data.organizer_can_edit = ["bonus", "track"]
        cls.allowed_day = AttendanceAllowedDay.objects.create(
            day="2026-02-02", 
            track=cls.track_python
        )
        cls.settings_data.save()

        with TestClient(core_bolt) as client:
            reg_res = client.post(
                "/api/register/",
                json={
                    "name": "John Doe",
                    "email": "john@example.com",
                    "collage_code": "C2302986",
                    "request_track_id": cls.track_python.pk,
                    "phone_number": "+201100093367"
                }
            )
            assert reg_res.status_code == 201, f"request failed with {reg_res.status_code}, data = {reg_res.json()}"
    
    def get_org_token(self) -> dict[str, str]:
        with TestClient(core_bolt) as client:
            log_res = client.post(
                "/api/login/",
                json={
                    "email": self.user.email,
                    "password": "password"
                }
            )
        self.assertEqual(log_res.status_code, 200)
        token = log_res.cookies.get("access_token")
        self.assertIsNotNone(token)
        return {"access_token": str(token)}
    
    def test_get_members_by_track(self) -> None:
        tokens = self.get_org_token()
        with TestClient(bolt) as client:
            client.cookies = tokens
            response = client.get(f"/api/organizer/members/{self.track_python.slug}/")
        
        self.assertEqual(response.status_code, 200)
        data = decompress_zstd(response.content)
        self.assertEqual(len(data), 1) # type: ignore
        self.assertEqual(data[0]['code'], "p-1") # type: ignore

    def test_update_valid_member_data(self) -> None:
        """Test updating a simple field via MemberEditType.DATA"""
        token = self.get_org_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
                "/api/organizer/members/Python/", 
                json={
                    "code": "p-1",
                    "field": "bonus",
                    "value": 5,
                    "type": MemberEditType.DATA
                }
            )
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
    
    def test_update_not_allowed_field(self) -> None:
        """Test updating an invalid simple field"""
        
        token = self.get_org_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
                "/api/organizer/members/python/", 
                json={
                    "code": "p-1",
                    "field": "name",
                    "value": "james",
                    "type": MemberEditType.DATA
                }
            )
        
        self.assertEqual(response.status_code, status.HTTP_403_FORBIDDEN)
        self.assertDictEqual(response.json(), {"detail": "field name is not allowed"})
    
    def test_update_invalid_member_data(self) -> None:
        """Test updating a unknown member"""

        token = self.get_org_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
                "/api/organizer/members/python/", 
                json={
                    "code": "p-6",
                    "field": "name",
                    "value": "james",
                    "type": MemberEditType.DATA
                },
            )
        
        self.assertEqual(response.status_code, status.HTTP_404_NOT_FOUND)
        self.assertDictEqual(response.json(), {"detail": "Member with code p-6 Does not exists"})

    def test_create_attendance_record(self) -> None:
        """Test creating a new attendance record via MemberEditType.ATTENDANCE"""
        
        token = self.get_org_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
                "/api/organizer/members/Python/",
                json={
                    "code": "p-1",
                    "field": "2026-02-02",
                    "value": AttendanceStatus.PRESENT,
                    "type": MemberEditType.ATTENDANCE
                }
            )
        
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertTrue(Attendance.objects.filter(member_id='p-1', status=AttendanceStatus.PRESENT).exists())

    def test_move_member_to_another_track(self) -> None:
        """Test the move_member_to_another_track logic"""

        token = self.get_org_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
                "/api/organizer/members/python/",
                json={
                    "code": "p-1",
                    "field": "track",
                    "value": "Java",
                    "type": MemberEditType.DATA
                }
            )
        self.assertEqual(response.status_code, status.HTTP_204_NO_CONTENT)
        self.assertFalse(Member.objects.filter(code="p-1", track__name="Python").exists())
        self.assertTrue(Member.objects.filter(code="j-1", track__name="Java").exists())

    def test_get_attendance_days(self) -> None:
        tokens = self.get_org_token()
        with TestClient(bolt) as client:
            client.cookies = tokens
            response = client.get(f"/api/organizer/attendance/{self.track_python.slug}/days/")
        
        self.assertEqual(response.status_code, 200)
        data = decompress_zstd(response.content)
        self.assertEqual(len(data), 1)
        self.assertEqual(data[0]['day'], "2026-02-02")

    def test_create_attendance_day(self) -> None:
        token = self.get_org_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
                "/api/organizer/attendance/python/days/",
                json={"day": "2026-03-03"}
            )
        self.assertEqual(response.status_code, status.HTTP_201_CREATED)
        self.assertTrue(AttendanceAllowedDay.objects.filter(day="2026-03-03").exists())

    def test_create_duplicate_attendance_day(self) -> None:
        token = self.get_org_token()
        with TestClient(bolt, headers={"Sec-Fetch-Site": "same-origin"}) as client:
            client.cookies = token # type: ignore
            response = client.post(
                "/api/organizer/attendance/python/days/",
                json={"day": "2026-02-02"}
            )
        self.assertEqual(response.status_code, status.HTTP_400_BAD_REQUEST)
        self.assertIn("already exists", response.json()['detail'])
        