from app import database


def test_get_db_closes_session_when_dependency_finishes(monkeypatch):
    class CloseTrackingSession:
        closed = False

        def close(self):
            self.closed = True

    session = CloseTrackingSession()
    monkeypatch.setattr(database, "SessionLocal", lambda: session)

    dependency = database.get_db()
    assert next(dependency) is session

    dependency.close()

    assert session.closed is True
