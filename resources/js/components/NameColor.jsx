import { useState, useEffect } from "react";
import axios from "axios";

const NameColor = () => {
    const [nameColors, setNameColors] = useState([]);
    const [error, setError] = useState(null);
    const [name, setName] = useState("");
    const [color, setColor] = useState("");
    const [editId, setEditId] = useState(null);

    useEffect(() => {
        fetchNameColors();
    }, []);

    const fetchNameColors = async () => {
        try {
            setError(null);
            const response = await axios.get("/api/name-colors");
            setNameColors(response.data);
        } catch {
            setError("Failed to fetch entries");
        }
    };

    const handleSubmit = async (e) => {
        e.preventDefault();
        try {
            setError(null);
            await axios.post("/api/name-colors", { name, color });
            setName("");
            setColor("");
            fetchNameColors();
        } catch {
            setError("Failed to add entry");
        }
    };

    const handleEditSubmit = async (e) => {
        e.preventDefault();
        try {
            setError(null);
            await axios.patch(`/api/name-colors/${editId}`, { name, color });
            setEditId(null);
            setName("");
            setColor("");
            fetchNameColors();
        } catch {
            setError("Failed to edit entry");
        }
    };

    const handleEdit = (item) => {
        setName(item.name);
        setColor(item.color);
        setEditId(item.id);
    };

    const handleDelete = async (id) => {
        try {
            setError(null);
            await axios.delete(`/api/name-colors/${id}`);
            fetchNameColors();
        } catch {
            setError("Failed to delete entry");
        }
    };

    return (
        <div>
            <h2 className="page-title">Name &amp; color manager</h2>
            <p className="page-lead">
                Original CRUD demo kept for continuity with the Blade route at{" "}
                <a href="/blade">/blade</a> and the <code>/api/name-colors</code> API.
            </p>

            {error && <div className="notice notice--error">{error}</div>}

            <div className="card-panel">
                <form onSubmit={editId ? handleEditSubmit : handleSubmit}>
                    <div className="form-grid">
                        <div className="field">
                            <label htmlFor="nc-name">Name</label>
                            <input
                                id="nc-name"
                                type="text"
                                placeholder="e.g. Team A"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                required
                            />
                        </div>
                        <div className="field">
                            <label htmlFor="nc-color">Color</label>
                            <input
                                id="nc-color"
                                type="text"
                                placeholder="e.g. #2dd4bf or coral"
                                value={color}
                                onChange={(e) => setColor(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    <div className="form-actions">
                        <button type="submit" className="btn btn-primary">
                            {editId ? "Update entry" : "Add entry"}
                        </button>
                        {editId && (
                            <button
                                type="button"
                                className="btn btn-ghost"
                                onClick={() => {
                                    setEditId(null);
                                    setName("");
                                    setColor("");
                                }}
                            >
                                Cancel edit
                            </button>
                        )}
                    </div>
                </form>
            </div>

            {nameColors.length === 0 ? (
                <p className="empty-hint">No entries yet — add a name and color above.</p>
            ) : (
                <section className="section">
                    <div className="section-head">
                        <div>
                            <h3 className="section-title">Stored entries</h3>
                            <p className="section-desc">{nameColors.length} row(s)</p>
                        </div>
                    </div>
                    <div className="data-table-wrap">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Name</th>
                                    <th>Color</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {nameColors.map((item) => (
                                    <tr key={item.id}>
                                        <td>{item.name}</td>
                                        <td>
                                            <span className="color-swatch">
                                                <span
                                                    className="color-dot"
                                                    style={{
                                                        background: item.color,
                                                    }}
                                                    title={item.color}
                                                />
                                                {item.color}
                                            </span>
                                        </td>
                                        <td>
                                            <div className="row-actions">
                                                <button
                                                    type="button"
                                                    className="btn btn-ghost btn-sm"
                                                    onClick={() => handleEdit(item)}
                                                >
                                                    Edit
                                                </button>
                                                <button
                                                    type="button"
                                                    className="btn btn-danger-ghost btn-sm"
                                                    onClick={() => handleDelete(item.id)}
                                                >
                                                    Delete
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </section>
            )}
        </div>
    );
};

export default NameColor;
