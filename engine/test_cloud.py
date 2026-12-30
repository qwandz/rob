import os
from unittest import TestCase, mock
from fastapi.testclient import TestClient
from engine import cloud


class GatewayTest(TestCase):
    def test_lock_and_queue(self):
        key = "k" * 48
        with mock.patch.dict(os.environ, FOLIO_TOKEN=key, FOLIO_ENABLE="0"), \
                mock.patch.object(cloud, "jobs", {}), mock.patch.object(cloud, "render") as gpu:
            web = TestClient(cloud.gateway.local())
            self.assertEqual(web.get("/health").status_code, 401)
            web.headers["Authorization"] = "Bearer " + key
            self.assertFalse(web.get("/health").json()["enabled"])
            data = {"idea":"A lost star", "count":1}
            self.assertEqual(web.post("/films", data=data).status_code, 403)
            gpu.spawn.assert_not_called()
            os.environ["FOLIO_ENABLE"] = "1"
            gpu.spawn.return_value.object_id = "fc-test"
            job = web.post("/films", data=data).json()["id"]
            gpu.spawn.assert_called_once_with(job, "A lost star", 1, b"")
            with mock.patch.object(cloud.modal.FunctionCall, "from_id") as calls:
                calls.return_value.get.side_effect = TimeoutError
                self.assertEqual(web.get("/films/"+job).json()["state"], "running")
                self.assertEqual(web.post("/films", data=data).status_code, 409)
                calls.return_value.get.side_effect = cloud.modal.exception.FunctionTimeoutError()
                self.assertEqual(web.get("/films/"+job).json()["state"], "failed")
                self.assertEqual(web.post("/films/"+job+"/resume").status_code, 200)
