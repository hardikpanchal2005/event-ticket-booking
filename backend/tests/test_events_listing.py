from datetime import datetime, time, timedelta, timezone


def test_list_returns_only_upcoming_events_in_start_order(
    client, make_user, auth_headers, make_event
):
    user = make_user()
    headers = auth_headers(user)
    late = make_event(code="LATE", starts_at=datetime.now(timezone.utc) + timedelta(days=4))
    make_event(code="STARTED", starts_at=datetime.now(timezone.utc) - timedelta(minutes=1))
    early = make_event(code="EARLY", starts_at=datetime.now(timezone.utc) + timedelta(days=1))

    response = client.get("/api/events", headers=headers)

    assert response.status_code == 200
    assert [event["code"] for event in response.json()] == [early.code, late.code]


def test_list_requires_login(client):
    assert client.get("/api/events").status_code == 401


def test_search_supports_each_filter_and_combines_filters(
    client, make_user, auth_headers, make_event
):
    headers = auth_headers(make_user())
    target = make_event(
        code="TARGET",
        name="Northern Lights Gala",
        venue="Grand Arena",
        category="theatre",
        starts_at=datetime(2030, 6, 15, 18, tzinfo=timezone.utc),
        price_paise=75000,
    )
    make_event(
        code="OTHER",
        name="Other Show",
        venue="City Centre",
        category="concert",
        starts_at=datetime(2030, 6, 16, 18, tzinfo=timezone.utc),
        price_paise=100000,
    )

    filters = [
        ({"name": "lights"}, ["TARGET"]),
        ({"venue": "arena"}, ["TARGET"]),
        ({"category": "THEATRE"}, ["TARGET"]),
        ({"date_from": "2030-06-15"}, ["TARGET", "OTHER"]),
        ({"date_to": "2030-06-15"}, ["TARGET"]),
        ({"min_price": "75000"}, ["TARGET", "OTHER"]),
        ({"max_price": "75000"}, ["TARGET"]),
        (
            {
                "name": "NORTHERN",
                "venue": "grand",
                "category": "theatre",
                "date_from": "2030-06-15",
                "date_to": "2030-06-15",
                "min_price": "75000",
                "max_price": "75000",
            },
            ["TARGET"],
        ),
    ]

    for query, expected_codes in filters:
        response = client.get("/api/events/search", params=query, headers=headers)
        assert response.status_code == 200, query
        assert [event["code"] for event in response.json()] == expected_codes, query


def test_date_range_includes_both_utc_day_edges(
    client, make_user, auth_headers, make_event
):
    headers = auth_headers(make_user())
    day = datetime.now(timezone.utc).date() + timedelta(days=3)
    first = make_event(
        code="DAY-START",
        starts_at=datetime.combine(day, time.min, timezone.utc),
    )
    last = make_event(
        code="DAY-END",
        starts_at=datetime.combine(day, time.max, timezone.utc),
    )
    make_event(
        code="NEXT-DAY",
        starts_at=datetime.combine(day + timedelta(days=1), time.min, timezone.utc),
    )

    response = client.get(
        "/api/events/search",
        params={"date_from": day.isoformat(), "date_to": day.isoformat()},
        headers=headers,
    )

    assert response.status_code == 200
    assert {event["code"] for event in response.json()} == {first.code, last.code}


def test_search_invalid_ranges_return_400(client, make_user, auth_headers):
    headers = auth_headers(make_user())
    price_response = client.get(
        "/api/events/search",
        params={"min_price": "20", "max_price": "10"},
        headers=headers,
    )
    date_response = client.get(
        "/api/events/search",
        params={"date_from": "2030-06-02", "date_to": "2030-06-01"},
        headers=headers,
    )

    assert price_response.status_code == 400
    assert date_response.status_code == 400


def test_search_route_is_resolved_and_no_matches_return_empty_list(
    client, make_user, auth_headers
):
    response = client.get(
        "/api/events/search",
        params={"name": "nothing matches"},
        headers=auth_headers(make_user()),
    )

    assert response.status_code == 200
    assert response.json() == []
