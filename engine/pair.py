"""Create a private connection file and matching worker credential once."""
import io
import json
import re
import secrets
import sys

import modal


def provision(workspace):
    if not re.fullmatch("[a-z0-9-]+", workspace):
        raise ValueError("Invalid workspace")
    key = secrets.token_urlsafe(48)
    connection = dict(origin=f"https://{workspace}--folio.modal.run", key=key)
    modal.Volume.objects.create("folio-pairing", allow_existing=True)
    pairing = modal.Volume.from_name("folio-pairing")
    with pairing.batch_upload() as batch:
        batch.put_file(io.BytesIO(json.dumps(connection).encode()), "/folio.json")
    modal.Secret.objects.create("folio-access", {"FOLIO_TOKEN": key, "FOLIO_ENABLE": "0"})


if __name__ == "__main__":
    provision(sys.argv[1])
