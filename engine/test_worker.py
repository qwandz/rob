from unittest import TestCase, mock
from fastapi.testclient import TestClient
from tempfile import TemporaryDirectory
from pathlib import Path
from . import server as s
import subprocess


class Worker(TestCase):
    def test_pipeline(self):
        with TemporaryDirectory() as root, mock.patch.object(s, "ROOT", Path(root)), mock.patch.dict(
                s.os.environ, FOLIO_TOKEN="a"*32):
            client = TestClient(s.app)
            self.assertEqual(client.get("/films/"+ "1"*32).status_code,401)
            client.headers["Authorization"]="Bearer "+"a"*32
            data = {"idea":"Lost on Mars", "count":2}
            self.assertEqual(client.post("/films",data=data,files={"image":("x",b"x")}).status_code,422)
            scene=s.Scene(frame="A crater", action="Tilt up", voice="Quiet", effects="Wind")
            script=s.Script(cast="One explorer",shots=[scene,scene])

            def fixtures(folder, script, report):
                for i,color in enumerate(["red","blue"]):
                    raw=folder/"raw.mp4"
                    s.ff("-f","lavfi","-i",f"color={color}:s=144x256:r=24:d=5",
                         "-f","lavfi","-i","anullsrc=d=5",raw)
                    s.normalize(raw,folder/f"{i}.mp4")

            with mock.patch.object(s,"plan",return_value=script),mock.patch.object(
                    s,"generate",side_effect=fixtures):
                job=client.post("/films",data=data).json()["id"]
                self.assertTrue(s.LOCK.acquire(timeout=40))
                s.LOCK.release()
                url="/films/"+job
                self.assertEqual(client.get(url).json()["state"],"done")
                self.assertEqual(client.get(url+"/video").content[4:8], b"ftyp")
                duration=subprocess.check_output(["ffprobe","-v","error","-show_entries",
                    "format=duration","-of","csv=p=0",Path(root)/job/"film.mp4"])
                self.assertAlmostEqual(float(duration),10,delta=.1)
                folder=Path(root)/job
                (folder/"status.json").write_text('{"state":"running"}')
                self.assertEqual(client.get(url).json()["state"],"failed")
                self.assertEqual(client.post(url+"/resume").status_code,200)
                self.assertTrue(s.LOCK.acquire(timeout=40))
                s.LOCK.release()
                self.assertEqual(client.get(url).json()["state"],"done")
